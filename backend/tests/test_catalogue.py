"""Run with:  pytest   (temporary SQLite database)"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.database import Base, get_db
from app.main import app
from app import models
from app.security import hash_password
import seed

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
Session = sessionmaker(bind=engine)
P = "/api/v1"


def override_db():
    db = Session()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    db = Session()
    for name, subs in seed.CATEGORIES.items():
        parent = models.Category(name=name)
        db.add(parent); db.flush()
        for s in subs:
            db.add(models.Category(name=s, parent_id=parent.id))
    db.commit()
    seed.seed_demo(db)
    db.commit()
    db.close()
    app.dependency_overrides[get_db] = override_db
    yield TestClient(app)
    app.dependency_overrides.clear()


def login(client, email, password, role="customer"):
    r = client.post(f"{P}/auth/login", json={"identifier": email, "password": password, "role": role})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_home_has_sections(client):
    d = client.get(f"{P}/home").json()
    assert len(d["banners"]) == 4 and len(d["offers"]) == 4 and d["new_arrivals"]


def test_list_filters_and_search(client):
    all_ = client.get(f"{P}/products?limit=48").json()
    assert all_["total"] == len(seed.DEMO_PRODUCTS)
    cats = client.get(f"{P}/categories").json()
    books = next(c for c in cats if c["name"] == "Books")
    r = client.get(f"{P}/products?category_id={books['id']}&limit=48").json()
    assert r["total"] == 6
    assert client.get(f"{P}/products?q=earbuds").json()["total"] == 1
    assert client.get(f"{P}/products?in_stock=true&limit=48").json()["total"] == len(seed.DEMO_PRODUCTS) - 1
    cheap = client.get(f"{P}/products?max_price=300&limit=48").json()["items"]
    assert cheap and all(p["price"] <= 300 for p in cheap)


def test_search_relevance_multiword_and_pagination(client):
    db = Session()
    seller = db.query(models.Seller).first()
    category = db.query(models.Category).first()
    products = [
        models.Product(seller_id=seller.id, category_id=category.id, name="SearchRankWidget", price=10, stock=1),
        models.Product(seller_id=seller.id, category_id=category.id, name="SearchRankWidget Plus", price=10, stock=1),
        models.Product(seller_id=seller.id, category_id=category.id, name="Premium SearchRankWidget", price=10, stock=1),
        models.Product(seller_id=seller.id, category_id=category.id, name="Generic Accessory",
                       description="SearchRankWidget", price=10, stock=1),
    ]
    db.add_all(products)
    db.commit()
    expected_names = [product.name for product in products]
    db.close()

    first_page = client.get(
        f"{P}/products?q=SearchRankWidget&sort=relevance&limit=2&page=1"
    ).json()
    second_page = client.get(
        f"{P}/products?q=SearchRankWidget&sort=relevance&limit=2&page=2"
    ).json()
    assert [item["name"] for item in first_page["items"]] == expected_names[:2]
    assert [item["name"] for item in second_page["items"]] == expected_names[2:]
    assert first_page["pages"] == 2 and second_page["page"] == 2

    multiword = client.get(
        f"{P}/products?q=SearchRankWidget%20Plus&sort=relevance&limit=48"
    ).json()
    assert "SearchRankWidget Plus" in [item["name"] for item in multiword["items"]]


def test_product_suggestions_are_limited_to_six(client):
    db = Session()
    seller = db.query(models.Seller).first()
    category = db.query(models.Category).first()
    db.add_all([
        models.Product(
            seller_id=seller.id,
            category_id=category.id,
            name=f"SuggestionProbe {number}",
            price=10,
            stock=1,
        )
        for number in range(7)
    ])
    db.commit()
    db.close()

    response = client.get(f"{P}/products/suggestions?q=SuggestionProbe")
    assert response.status_code == 200
    assert len(response.json()) == 6
    assert all(item["name"].startswith("SuggestionProbe") for item in response.json())


def test_product_sellers_are_approved_and_filter_results(client):
    db = Session()
    expected_seller_ids = {
        seller_id
        for (seller_id,) in (
            db.query(models.Seller.id)
            .join(models.Product, models.Product.seller_id == models.Seller.id)
            .join(models.User, models.Seller.user_id == models.User.id)
            .filter(
                models.Product.status == "active",
                models.Seller.status == "approved",
                models.User.status == "active",
            )
            .distinct()
            .all()
        )
    }
    db.close()

    sellers = client.get(f"{P}/products/sellers").json()
    assert {seller["id"] for seller in sellers} == expected_seller_ids
    assert sellers

    selected = sellers[0]
    products = client.get(f"{P}/products?seller_id={selected['id']}&limit=48").json()
    assert products["items"]
    assert all(item["seller_name"] == selected["shop_name"] for item in products["items"])
    assert client.get(f"{P}/products?seller_id=999999").json()["total"] == 0


def test_hidden_product_not_visible(client):
    db = Session()
    p = db.query(models.Product).first()
    p.status = "hidden"; pid = p.id; db.commit()
    assert client.get(f"{P}/products/{pid}").status_code == 404


def test_blocked_seller_products_hidden(client):
    db = Session()
    db.query(models.Seller).update({"status": "blocked"}); db.commit()
    assert client.get(f"{P}/products").json()["total"] == 0


def test_product_detail_and_stock_status(client):
    items = client.get(f"{P}/products?limit=48").json()["items"]
    sandals = next(i for i in items if i["name"] == "Leather sandals")
    assert sandals["stock_status"] == "out_of_stock"
    d = client.get(f"{P}/products/{sandals['id']}").json()
    assert d["seller"]["shop_name"] == "Urban Basics" and "rating_summary" in d


def test_review_needs_delivered_order(client):
    h = login(client, "customer@urbancart.local", "Customer@123")
    pid = client.get(f"{P}/products").json()["items"][0]["id"]
    assert client.post(f"{P}/products/{pid}/reviews", json={"rating": 5}, headers=h).status_code == 403
    db = Session()
    cust = db.query(models.User).filter_by(email="customer@urbancart.local").first()
    prod = db.get(models.Product, pid)
    order = models.Order(order_number="UC1", customer_id=cust.id, seller_id=prod.seller_id, payment_method="cod", status="delivered")
    order.items.append(models.OrderItem(product_id=pid, name=prod.name, price=prod.price, quantity=1))
    db.add(order); db.commit()
    order_payload = next(
        entry for entry in client.get(f"{P}/orders", headers=h).json()
        if entry["order_number"] == "UC1"
    )
    order_item = next(item for item in order_payload["items"] if item["product_id"] == pid)
    assert order_item["has_reviewed"] is False
    assert client.post(f"{P}/products/{pid}/reviews", json={"rating": 5, "title": "Good"}, headers=h).status_code == 201
    order_payload = next(
        entry for entry in client.get(f"{P}/orders", headers=h).json()
        if entry["order_number"] == "UC1"
    )
    order_item = next(item for item in order_payload["items"] if item["product_id"] == pid)
    assert order_item["has_reviewed"] is True
    assert client.post(f"{P}/products/{pid}/reviews", json={"rating": 4}, headers=h).status_code == 409


def test_wishlist_add_list_remove(client):
    h = login(client, "customer@urbancart.local", "Customer@123")
    pid = client.get(f"{P}/products").json()["items"][0]["id"]
    assert client.post(f"{P}/wishlist/{pid}", headers=h).status_code == 201
    assert client.post(f"{P}/wishlist/{pid}", headers=h).status_code == 201     # safe to repeat
    assert len(client.get(f"{P}/wishlist", headers=h).json()) == 1
    assert client.delete(f"{P}/wishlist/{pid}", headers=h).status_code == 204
    assert client.get(f"{P}/wishlist", headers=h).json() == []
    assert client.get(f"{P}/wishlist").status_code == 401


def test_seller_delete_hides_product_with_reviews(client):
    headers = login(client, "seller@urbancart.local", "Seller@123", role="seller")
    db = Session()
    review = (
        db.query(models.Review)
        .outerjoin(models.OrderItem, models.OrderItem.product_id == models.Review.product_id)
        .filter(models.OrderItem.id.is_(None))
        .first()
    )
    product_id = review.product_id
    review_count = db.query(models.Review).filter_by(product_id=product_id).count()
    db.close()

    response = client.delete(f"{P}/seller/products/{product_id}", headers=headers)

    assert response.status_code == 200
    assert "review history" in response.json()["message"]
    db = Session()
    assert db.get(models.Product, product_id).status == "hidden"
    assert db.query(models.Review).filter_by(product_id=product_id).count() == review_count
    db.close()


@pytest.mark.parametrize(
    "reference_model",
    [models.CartItem, models.WishlistItem],
    ids=["cart", "wishlist"],
)
def test_seller_delete_hides_product_with_customer_references(client, reference_model):
    seller_headers = login(client, "seller@urbancart.local", "Seller@123", role="seller")
    db = Session()
    product = (
        db.query(models.Product)
        .outerjoin(models.Review, models.Review.product_id == models.Product.id)
        .outerjoin(models.OrderItem, models.OrderItem.product_id == models.Product.id)
        .filter(models.Review.id.is_(None), models.OrderItem.id.is_(None))
        .first()
    )
    customer = db.query(models.User).filter_by(email="reviewer1@urbancart.local").one()
    product_id = product.id
    reference = reference_model(user_id=customer.id, product_id=product_id)
    db.add(reference)
    db.commit()
    reference_id = reference.id
    db.close()

    response = client.delete(f"{P}/seller/products/{product_id}", headers=seller_headers)

    assert response.status_code == 200
    assert "customer cart or wishlist" in response.json()["message"]
    db = Session()
    assert db.get(models.Product, product_id).status == "hidden"
    assert db.get(reference_model, reference_id) is not None
    db.close()

    customer_headers = login(client, "reviewer1@urbancart.local", "Reviewer@123")
    if reference_model is models.CartItem:
        cart = client.get(f"{P}/cart", headers=customer_headers).json()
        item = next(item for item in cart["items"] if item["id"] == reference_id)
        assert item["problem"]["code"] == "no_longer_available"
        assert client.delete(f"{P}/cart/items/{reference_id}", headers=customer_headers).status_code == 200
    else:
        wishlist = client.get(f"{P}/wishlist", headers=customer_headers).json()
        item = next(item for item in wishlist if item["id"] == product_id)
        assert item["unavailable"] is True
        assert client.delete(f"{P}/wishlist/{product_id}", headers=customer_headers).status_code == 204
