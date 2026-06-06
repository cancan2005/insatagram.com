from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import Any, List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

# ------------------ Config ------------------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'dev-secret-change-me')
JWT_ALGORITHM = "HS256"
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@rivabulvaraspava.com')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'Admin123!')

app = FastAPI(title="Riva Bulvar Aspava API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ------------------ Auth utils ------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def require_admin(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Yetkilendirme gerekli")
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Oturum süresi doldu")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Geçersiz token")
    user = await db.users.find_one({"id": payload.get("sub")}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Kullanıcı bulunamadı")
    return user


# ------------------ Models ------------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    token: str
    user: dict


class MenuItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name_tr: str
    name_en: str
    description_tr: str = ""
    description_en: str = ""
    price: float
    category: str  # aspava, kebap, izgara, corba, tatli, icecek
    image_url: str = ""
    featured: bool = False
    active: bool = True
    order: int = 0
    created_at: str = Field(default_factory=now_iso)


class MenuItemInput(BaseModel):
    name_tr: str
    name_en: str
    description_tr: str = ""
    description_en: str = ""
    price: float
    category: str
    image_url: str = ""
    featured: bool = False
    active: bool = True
    order: int = 0


class GalleryImage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    url: str
    caption_tr: str = ""
    caption_en: str = ""
    category: str = "food"  # food, venue
    order: int = 0
    created_at: str = Field(default_factory=now_iso)


class GalleryImageInput(BaseModel):
    url: str
    caption_tr: str = ""
    caption_en: str = ""
    category: str = "food"
    order: int = 0


class Reservation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    full_name: str
    phone: str
    date: str
    time: str
    party_size: int
    notes: str = ""
    status: str = "pending"  # pending, confirmed, cancelled
    created_at: str = Field(default_factory=now_iso)


class ReservationInput(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=6, max_length=30)
    date: str
    time: str
    party_size: int = Field(ge=1, le=50)
    notes: str = Field(default="", max_length=500)


class ReservationStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "cancelled"]


class Review(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    rating: int
    comment: str
    approved: bool = False
    created_at: str = Field(default_factory=now_iso)


class ReviewInput(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=5, max_length=800)


class ReviewApproval(BaseModel):
    approved: bool


class Settings(BaseModel):
    id: str = "main"
    phone: str = "+90 312 000 00 00"
    whatsapp: str = "905300000000"
    email: str = "info@rivabulvaraspava.com"
    address_tr: str = "Bulvar Caddesi No:1, Çankaya, Ankara"
    address_en: str = "Bulvar Street No:1, Cankaya, Ankara"
    hours_tr: str = "Her gün 10:00 - 24:00"
    hours_en: str = "Every day 10:00 - 24:00"
    instagram: str = "https://instagram.com/rivabulvaraspava"
    google_maps_embed: str = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d12230.000!2d32.8597!3d39.9334!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMznCsDU2JzAwLjAiTiAzMsKwNTEnMzUuMCJF!5e0!3m2!1str!2str!4v0000000000000"
    seo_title_tr: str = "Riva Bulvar Aspava | Ankara'nın Premium Aspava Deneyimi"
    seo_title_en: str = "Riva Bulvar Aspava | Premium Aspava Experience in Ankara"
    seo_description_tr: str = "Ankara'da geleneksel Aspava lezzetleri, kebaplar, ızgaralar ve tatlılar. Modern bir mekânda ailecek unutulmaz bir yemek deneyimi."
    seo_description_en: str = "Traditional Turkish Aspava flavors, kebabs, grills and desserts in Ankara. An unforgettable family dining experience in a modern venue."
    hero_title_tr: str = "Ateşin ve Geleneğin Buluştuğu Sofra"
    hero_title_en: str = "Where Fire Meets Tradition"
    hero_subtitle_tr: str = "Ankara'nın kalbinde, kuşaktan kuşağa aktarılan Aspava ustalığı."
    hero_subtitle_en: str = "In the heart of Ankara, Aspava mastery passed down through generations."

    # ----- Editable page content (Home) -----
    home_hero_badge_tr: str = "ANKARA · 1998'DEN BERİ"
    home_hero_badge_en: str = "ANKARA · SINCE 1998"
    home_featured_title_tr: str = "Şefin İmza Lezzetleri"
    home_featured_title_en: str = "Chef's Signature Plates"
    home_featured_sub_tr: str = "Her gün özenle hazırlanan, geleneğin modern yorumları."
    home_featured_sub_en: str = "Carefully crafted daily, tradition reimagined."
    home_about_title_tr: str = "Bir Sofrada Bir Asır"
    home_about_title_en: str = "A Century at the Table"
    home_about_text_tr: str = "Köz ateşinden gelen sıcaklık, baharatların hikayesi ve ev yapımı pidenin kokusu... Riva Bulvar Aspava, Ankara'nın en köklü Aspava geleneğini Michelin titizliğiyle buluşturuyor."
    home_about_text_en: str = "The warmth of charcoal, the story of spices and the aroma of house-baked pide… Riva Bulvar Aspava merges Ankara's deepest Aspava tradition with Michelin-grade precision."
    home_reviews_title_tr: str = "Misafirlerimizden"
    home_reviews_title_en: str = "From Our Guests"
    home_contact_quick_tr: str = "Kısa Yoldan Ulaşın"
    home_contact_quick_en: str = "Quick Contact"
    home_contact_quick_sub_tr: str = "WhatsApp veya telefon ile anında rezervasyon ve bilgi."
    home_contact_quick_sub_en: str = "Instant reservations and info via WhatsApp or phone."

    # ----- Editable page content (About) -----
    about_story_title_tr: str = "Hikayemiz"
    about_story_title_en: str = "Our Story"
    about_story_text_tr: str = "Riva Bulvar Aspava, Ankara'nın kalbinde, üç kuşaktır süregelen bir geleneğin modern adresidir. Her tabağımız, ustalarımızın elinden geçen taze malzemelerle, gerçek köz ateşinde pişer. Hızdan değil, sabırdan beslenen bir mutfak anlayışıyla; her misafirimizi evimizin sofrasında ağırlar gibi karşılıyoruz."
    about_story_text_en: str = "Riva Bulvar Aspava is the modern home of a three-generation tradition in the heart of Ankara. Every plate is cooked over real charcoal, with fresh ingredients passing through our masters' hands. A cuisine driven by patience, not haste — every guest is welcomed as family at our table."
    about_mission_title_tr: str = "Misyonumuz"
    about_mission_title_en: str = "Our Mission"
    about_mission_text_tr: str = "Geleneksel Türk mutfağının özünü koruyarak, modern bir restoran deneyimi sunmak. Her tabakta ustalık, her serviste samimiyet."
    about_mission_text_en: str = "To preserve the essence of traditional Turkish cuisine while delivering a modern restaurant experience. Craft in every plate, sincerity in every service."
    about_vision_title_tr: str = "Vizyonumuz"
    about_vision_title_en: str = "Our Vision"
    about_vision_text_tr: str = "Ankara'nın gastronomi kültürünü dünya ölçeğine taşımak ve Türk mutfağının zarafetini global lezzet hafızasına kazımak."
    about_vision_text_en: str = "To carry Ankara's gastronomic culture to a global scale and engrave the elegance of Turkish cuisine into the world's flavor memory."
    about_quality_title_tr: str = "Kalite ve Hijyen"
    about_quality_title_en: str = "Quality & Hygiene"
    about_quality_text_tr: str = "ISO standartlarında işleyen mutfak süreçleri, her gün denetlenen tedarik zinciri ve özenle seçilmiş yerli üreticilerle çalışıyoruz. Hijyen, tartışılmaz önceliğimizdir."
    about_quality_text_en: str = "Kitchen processes operating at ISO standards, a supply chain audited daily, and partnerships with hand-picked local producers. Hygiene is our non-negotiable priority."

    # ----- Page subtitles -----
    menu_subtitle_tr: str = "Köz, tencere ve fırının üç ustası."
    menu_subtitle_en: str = "Three masters: charcoal, pot and oven."
    gallery_subtitle_tr: str = "Mekânımızdan ve mutfağımızdan kareler."
    gallery_subtitle_en: str = "Frames from our venue and kitchen."
    reservation_subtitle_tr: str = "Sizi ağırlamak için bir masa ayırın."
    reservation_subtitle_en: str = "Reserve a table — we'd love to host you."
    reviews_subtitle_tr: str = "Sofranızdan, kalbinizden."
    reviews_subtitle_en: str = "From your table to your heart."
    contact_subtitle_tr: str = "Sizi duymak için buradayız."
    contact_subtitle_en: str = "We are here to listen."

    # ----- Footer -----
    footer_tagline_tr: str = "Ankara'nın kalbinde, geleneksel Aspava lezzetlerini premium bir deneyimle sunan butik restoran."
    footer_tagline_en: str = "A boutique restaurant in the heart of Ankara, serving traditional Aspava flavors in a premium experience."


class SettingsUpdate(BaseModel):
    phone: Optional[str] = None
    whatsapp: Optional[str] = None
    email: Optional[str] = None
    address_tr: Optional[str] = None
    address_en: Optional[str] = None
    hours_tr: Optional[str] = None
    hours_en: Optional[str] = None
    instagram: Optional[str] = None
    google_maps_embed: Optional[str] = None
    seo_title_tr: Optional[str] = None
    seo_title_en: Optional[str] = None
    seo_description_tr: Optional[str] = None
    seo_description_en: Optional[str] = None
    hero_title_tr: Optional[str] = None
    hero_title_en: Optional[str] = None
    hero_subtitle_tr: Optional[str] = None
    hero_subtitle_en: Optional[str] = None
    home_hero_badge_tr: Optional[str] = None
    home_hero_badge_en: Optional[str] = None
    home_featured_title_tr: Optional[str] = None
    home_featured_title_en: Optional[str] = None
    home_featured_sub_tr: Optional[str] = None
    home_featured_sub_en: Optional[str] = None
    home_about_title_tr: Optional[str] = None
    home_about_title_en: Optional[str] = None
    home_about_text_tr: Optional[str] = None
    home_about_text_en: Optional[str] = None
    home_reviews_title_tr: Optional[str] = None
    home_reviews_title_en: Optional[str] = None
    home_contact_quick_tr: Optional[str] = None
    home_contact_quick_en: Optional[str] = None
    home_contact_quick_sub_tr: Optional[str] = None
    home_contact_quick_sub_en: Optional[str] = None
    about_story_title_tr: Optional[str] = None
    about_story_title_en: Optional[str] = None
    about_story_text_tr: Optional[str] = None
    about_story_text_en: Optional[str] = None
    about_mission_title_tr: Optional[str] = None
    about_mission_title_en: Optional[str] = None
    about_mission_text_tr: Optional[str] = None
    about_mission_text_en: Optional[str] = None
    about_vision_title_tr: Optional[str] = None
    about_vision_title_en: Optional[str] = None
    about_vision_text_tr: Optional[str] = None
    about_vision_text_en: Optional[str] = None
    about_quality_title_tr: Optional[str] = None
    about_quality_title_en: Optional[str] = None
    about_quality_text_tr: Optional[str] = None
    about_quality_text_en: Optional[str] = None
    menu_subtitle_tr: Optional[str] = None
    menu_subtitle_en: Optional[str] = None
    gallery_subtitle_tr: Optional[str] = None
    gallery_subtitle_en: Optional[str] = None
    reservation_subtitle_tr: Optional[str] = None
    reservation_subtitle_en: Optional[str] = None
    reviews_subtitle_tr: Optional[str] = None
    reviews_subtitle_en: Optional[str] = None
    contact_subtitle_tr: Optional[str] = None
    contact_subtitle_en: Optional[str] = None
    footer_tagline_tr: Optional[str] = None
    footer_tagline_en: Optional[str] = None


class Slider(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    image_url: str
    title_tr: str = ""
    title_en: str = ""
    subtitle_tr: str = ""
    subtitle_en: str = ""
    order: int = 0


class SliderInput(BaseModel):
    image_url: str
    title_tr: str = ""
    title_en: str = ""
    subtitle_tr: str = ""
    subtitle_en: str = ""
    order: int = 0


# ------------------ Routes: Public ------------------
@api_router.get("/")
async def root() -> dict[str, str]:
    return {"message": "Riva Bulvar Aspava API", "status": "ok"}


@api_router.get("/settings")
async def get_settings() -> dict[str, Any]:
    doc = await db.settings.find_one({"id": "main"}, {"_id": 0})
    defaults = Settings().model_dump()
    if not doc:
        await db.settings.insert_one({**defaults})
        return defaults
    # Merge defaults with stored values so newly added fields appear without migration
    return {**defaults, **doc}


@api_router.put("/settings")
async def update_settings(update: SettingsUpdate, admin: dict = Depends(require_admin)) -> dict[str, Any]:
    payload = {k: v for k, v in update.model_dump().items() if v is not None}
    await db.settings.update_one({"id": "main"}, {"$set": payload}, upsert=True)
    doc = await db.settings.find_one({"id": "main"}, {"_id": 0})
    defaults = Settings().model_dump()
    return {**defaults, **doc}


# Menu
@api_router.get("/menu")
async def list_menu(category: Optional[str] = None, featured: Optional[bool] = None) -> list[dict[str, Any]]:
    q: dict[str, Any] = {"active": True}
    if category:
        q["category"] = category
    if featured is not None:
        q["featured"] = featured
    items = await db.menu.find(q, {"_id": 0}).sort([("order", 1), ("created_at", 1)]).to_list(500)
    return items


@api_router.get("/menu/all")
async def list_all_menu(admin: dict = Depends(require_admin)) -> list[dict[str, Any]]:
    items = await db.menu.find({}, {"_id": 0}).sort([("order", 1)]).to_list(1000)
    return items


@api_router.post("/menu")
async def create_menu(item: MenuItemInput, admin: dict = Depends(require_admin)) -> dict[str, Any]:
    obj = MenuItem(**item.model_dump())
    await db.menu.insert_one(obj.model_dump())
    return obj.model_dump()


@api_router.put("/menu/{item_id}")
async def update_menu(item_id: str, item: MenuItemInput, admin: dict = Depends(require_admin)) -> dict[str, Any]:
    res = await db.menu.update_one({"id": item_id}, {"$set": item.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Ürün bulunamadı")
    doc = await db.menu.find_one({"id": item_id}, {"_id": 0})
    return doc


@api_router.delete("/menu/{item_id}")
async def delete_menu(item_id: str, admin: dict = Depends(require_admin)) -> dict[str, bool]:
    res = await db.menu.delete_one({"id": item_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Ürün bulunamadı")
    return {"ok": True}


# Gallery
@api_router.get("/gallery")
async def list_gallery(category: Optional[str] = None) -> list[dict[str, Any]]:
    q: dict[str, Any] = {}
    if category:
        q["category"] = category
    items = await db.gallery.find(q, {"_id": 0}).sort([("order", 1), ("created_at", 1)]).to_list(500)
    return items


@api_router.post("/gallery")
async def create_gallery(item: GalleryImageInput, admin: dict = Depends(require_admin)) -> dict[str, Any]:
    obj = GalleryImage(**item.model_dump())
    await db.gallery.insert_one(obj.model_dump())
    return obj.model_dump()


@api_router.delete("/gallery/{item_id}")
async def delete_gallery(item_id: str, admin: dict = Depends(require_admin)) -> dict[str, bool]:
    res = await db.gallery.delete_one({"id": item_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Görsel bulunamadı")
    return {"ok": True}


# Reservations
@api_router.post("/reservations")
async def create_reservation(data: ReservationInput) -> dict[str, Any]:
    obj = Reservation(**data.model_dump())
    await db.reservations.insert_one(obj.model_dump())
    return obj.model_dump()


@api_router.get("/reservations")
async def list_reservations(admin: dict = Depends(require_admin)) -> list[dict[str, Any]]:
    items = await db.reservations.find({}, {"_id": 0}).sort([("created_at", -1)]).to_list(1000)
    return items


@api_router.patch("/reservations/{res_id}")
async def update_reservation(res_id: str, upd: ReservationStatusUpdate, admin: dict = Depends(require_admin)) -> dict[str, Any]:
    res = await db.reservations.update_one({"id": res_id}, {"$set": {"status": upd.status}})
    if res.matched_count == 0:
        raise HTTPException(404, "Rezervasyon bulunamadı")
    doc = await db.reservations.find_one({"id": res_id}, {"_id": 0})
    return doc


@api_router.delete("/reservations/{res_id}")
async def delete_reservation(res_id: str, admin: dict = Depends(require_admin)) -> dict[str, bool]:
    res = await db.reservations.delete_one({"id": res_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Rezervasyon bulunamadı")
    return {"ok": True}


# Reviews
@api_router.get("/reviews")
async def list_reviews() -> list[dict[str, Any]]:
    items = await db.reviews.find({"approved": True}, {"_id": 0}).sort([("created_at", -1)]).to_list(200)
    return items


@api_router.get("/reviews/all")
async def list_all_reviews(admin: dict = Depends(require_admin)) -> list[dict[str, Any]]:
    items = await db.reviews.find({}, {"_id": 0}).sort([("created_at", -1)]).to_list(1000)
    return items


@api_router.post("/reviews")
async def create_review(data: ReviewInput) -> dict[str, Any]:
    obj = Review(**data.model_dump())
    await db.reviews.insert_one(obj.model_dump())
    return obj.model_dump()


@api_router.patch("/reviews/{rev_id}")
async def approve_review(rev_id: str, upd: ReviewApproval, admin: dict = Depends(require_admin)) -> dict[str, Any]:
    res = await db.reviews.update_one({"id": rev_id}, {"$set": {"approved": upd.approved}})
    if res.matched_count == 0:
        raise HTTPException(404, "Yorum bulunamadı")
    doc = await db.reviews.find_one({"id": rev_id}, {"_id": 0})
    return doc


@api_router.delete("/reviews/{rev_id}")
async def delete_review(rev_id: str, admin: dict = Depends(require_admin)) -> dict[str, bool]:
    res = await db.reviews.delete_one({"id": rev_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Yorum bulunamadı")
    return {"ok": True}


# Slider
@api_router.get("/sliders")
async def list_sliders() -> list[dict[str, Any]]:
    items = await db.sliders.find({}, {"_id": 0}).sort([("order", 1)]).to_list(50)
    return items


@api_router.post("/sliders")
async def create_slider(item: SliderInput, admin: dict = Depends(require_admin)) -> dict[str, Any]:
    obj = Slider(**item.model_dump())
    await db.sliders.insert_one(obj.model_dump())
    return obj.model_dump()


@api_router.delete("/sliders/{sid}")
async def delete_slider(sid: str, admin: dict = Depends(require_admin)) -> dict[str, bool]:
    res = await db.sliders.delete_one({"id": sid})
    if res.deleted_count == 0:
        raise HTTPException(404, "Slider bulunamadı")
    return {"ok": True}


# Auth
@api_router.post("/auth/login", response_model=TokenOut)
async def login(data: LoginInput) -> dict[str, Any]:
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="E-posta veya şifre hatalı")
    token = create_access_token(user["id"], email)
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "name": user.get("name", "Admin"), "role": user.get("role", "admin")}}


@api_router.get("/auth/me")
async def me(admin: dict = Depends(require_admin)) -> dict[str, Any]:
    return admin


# Admin stats
@api_router.get("/admin/stats")
async def admin_stats(admin: dict = Depends(require_admin)) -> dict[str, int]:
    res_pending = await db.reservations.count_documents({"status": "pending"})
    res_total = await db.reservations.count_documents({})
    rev_pending = await db.reviews.count_documents({"approved": False})
    rev_total = await db.reviews.count_documents({})
    menu_total = await db.menu.count_documents({})
    gallery_total = await db.gallery.count_documents({})
    return {
        "reservations_pending": res_pending,
        "reservations_total": res_total,
        "reviews_pending": rev_pending,
        "reviews_total": rev_total,
        "menu_total": menu_total,
        "gallery_total": gallery_total,
    }


# ------------------ Seeding ------------------
SEED_MENU = [
    # Aspava signature
    {"name_tr": "Aspava Tabağı", "name_en": "Aspava Platter", "description_tr": "Ev yapımı pide, közlenmiş biber, soğan ve dana döner ile imza tabağımız.", "description_en": "Our signature plate with house pide, fire-roasted pepper, onion and beef döner.", "price": 320, "category": "aspava", "image_url": "https://images.pexels.com/photos/32986491/pexels-photo-32986491.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "featured": True, "order": 1},
    {"name_tr": "Etli Pide", "name_en": "Pide with Meat", "description_tr": "Taş fırında, ince kıyma ve baharatlarla pişirilen geleneksel pide.", "description_en": "Stone-baked pide with minced meat and traditional spices.", "price": 220, "category": "aspava", "image_url": "https://images.unsplash.com/photo-1580069491658-8220b0e8722d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "featured": True, "order": 2},
    # Kebap
    {"name_tr": "Adana Kebap", "name_en": "Adana Kebab", "description_tr": "El ile yoğrulan, kuyruk yağlı, közde pişirilen acılı kebap.", "description_en": "Hand-minced, charcoal-grilled spicy kebab with tail fat.", "price": 380, "category": "kebap", "image_url": "https://images.unsplash.com/photo-1532636875304-0c89119d9b4d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "featured": True, "order": 1},
    {"name_tr": "Urfa Kebap", "name_en": "Urfa Kebab", "description_tr": "Acısız, narin ve aromatik klasik Urfa kebabı.", "description_en": "Mild and aromatic classic Urfa kebab.", "price": 360, "category": "kebap", "image_url": "https://images.pexels.com/photos/32986491/pexels-photo-32986491.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "order": 2},
    {"name_tr": "Beyti Sarma", "name_en": "Beyti Wrap", "description_tr": "Yufkaya sarılı kebap, yoğurt ve domates sosuyla servis edilir.", "description_en": "Kebab wrapped in lavash, served with yogurt and tomato sauce.", "price": 420, "category": "kebap", "image_url": "https://images.unsplash.com/photo-1532636875304-0c89119d9b4d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "order": 3},
    # Izgara
    {"name_tr": "Kuzu Pirzola", "name_en": "Lamb Chops", "description_tr": "Süt kuzusu pirzola, kekik ve zeytinyağı marinasyon, közde pişirilir.", "description_en": "Milk-fed lamb chops, marinated in thyme and olive oil, charcoal grilled.", "price": 580, "category": "izgara", "image_url": "https://images.pexels.com/photos/1309071/pexels-photo-1309071.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "featured": True, "order": 1},
    {"name_tr": "Bonfile", "name_en": "Beef Tenderloin", "description_tr": "Dinlendirilmiş dana bonfile, karabiber sosu ile.", "description_en": "Aged beef tenderloin with cracked peppercorn sauce.", "price": 620, "category": "izgara", "image_url": "https://images.unsplash.com/photo-1532636875304-0c89119d9b4d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "order": 2},
    {"name_tr": "Tavuk Şiş", "name_en": "Chicken Skewer", "description_tr": "Marine edilmiş tavuk göğsü şiş, közde pişirilmiş sebzelerle.", "description_en": "Marinated chicken breast skewer with charred vegetables.", "price": 290, "category": "izgara", "image_url": "https://images.pexels.com/photos/1309071/pexels-photo-1309071.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "order": 3},
    # Çorba
    {"name_tr": "Mercimek Çorbası", "name_en": "Lentil Soup", "description_tr": "Geleneksel kırmızı mercimek çorbası, limon ve pul biberle.", "description_en": "Traditional red lentil soup, served with lemon and chili flakes.", "price": 95, "category": "corba", "image_url": "https://images.unsplash.com/photo-1580069491658-8220b0e8722d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "order": 1},
    {"name_tr": "İşkembe Çorbası", "name_en": "Tripe Soup", "description_tr": "Yoğun, sarımsaklı, geleneksel kış lezzeti.", "description_en": "Rich, garlicky traditional winter delicacy.", "price": 120, "category": "corba", "image_url": "https://images.unsplash.com/photo-1580069491658-8220b0e8722d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "order": 2},
    # Tatlı
    {"name_tr": "Fıstıklı Baklava", "name_en": "Pistachio Baklava", "description_tr": "Antep fıstığı ile el açması ince yufkalı baklava.", "description_en": "Hand-rolled phyllo baklava with Antep pistachio.", "price": 220, "category": "tatli", "image_url": "https://images.pexels.com/photos/36669809/pexels-photo-36669809.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "featured": True, "order": 1},
    {"name_tr": "Künefe", "name_en": "Künefe", "description_tr": "Hatay usulü taze peynirli künefe, kaymak ve fıstıkla.", "description_en": "Hatay-style künefe with fresh cheese, clotted cream and pistachio.", "price": 240, "category": "tatli", "image_url": "https://images.pexels.com/photos/36669809/pexels-photo-36669809.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "order": 2},
    # İçecek
    {"name_tr": "Ayran", "name_en": "Ayran", "description_tr": "El yapımı, köpüklü, geleneksel yoğurt içeceği.", "description_en": "Hand-whipped, frothy traditional yogurt drink.", "price": 45, "category": "icecek", "image_url": "https://images.unsplash.com/photo-1580069491658-8220b0e8722d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "order": 1},
    {"name_tr": "Şalgam Suyu", "name_en": "Şalgam (Turnip Juice)", "description_tr": "Adana usulü, acılı fermente şalgam suyu.", "description_en": "Adana-style spicy fermented turnip juice.", "price": 55, "category": "icecek", "image_url": "https://images.unsplash.com/photo-1580069491658-8220b0e8722d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "order": 2},
    {"name_tr": "Türk Kahvesi", "name_en": "Turkish Coffee", "description_tr": "Bakır cezvede, közde pişirilen geleneksel Türk kahvesi.", "description_en": "Traditional Turkish coffee brewed on hot ember in copper cezve.", "price": 75, "category": "icecek", "image_url": "https://images.pexels.com/photos/36669809/pexels-photo-36669809.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "order": 3},
]

SEED_GALLERY = [
    {"url": "https://images.pexels.com/photos/16046683/pexels-photo-16046683.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "caption_tr": "Mekan Atmosferi", "caption_en": "Venue Ambience", "category": "venue", "order": 1},
    {"url": "https://images.unsplash.com/photo-1709548145082-04d0cde481d4?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "caption_tr": "Loş Aydınlatma", "caption_en": "Dim Lighting", "category": "venue", "order": 2},
    {"url": "https://images.pexels.com/photos/32986491/pexels-photo-32986491.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "caption_tr": "Karışık Izgara", "caption_en": "Mixed Grill", "category": "food", "order": 3},
    {"url": "https://images.unsplash.com/photo-1532636875304-0c89119d9b4d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "caption_tr": "İmza Kebap", "caption_en": "Signature Kebab", "category": "food", "order": 4},
    {"url": "https://images.pexels.com/photos/36669809/pexels-photo-36669809.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "caption_tr": "Fıstıklı Baklava", "caption_en": "Pistachio Baklava", "category": "food", "order": 5},
    {"url": "https://images.pexels.com/photos/1309071/pexels-photo-1309071.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "caption_tr": "Köz Ateşi", "caption_en": "Charcoal Fire", "category": "venue", "order": 6},
    {"url": "https://images.unsplash.com/photo-1580069491658-8220b0e8722d?crop=entropy&cs=srgb&fm=jpg&q=85&w=940", "caption_tr": "Geleneksel Sofra", "caption_en": "Traditional Table", "category": "food", "order": 7},
]

SEED_REVIEWS = [
    {"name": "Mehmet Y.", "rating": 5, "comment": "Ankara'da yediğim en iyi Adana kebap. Mekan da bir o kadar şık.", "approved": True},
    {"name": "Ayşe K.", "rating": 5, "comment": "Servis kusursuz, atmosfer büyüleyici. Aileyle gidilebilecek en güzel yer.", "approved": True},
    {"name": "Selim D.", "rating": 4, "comment": "Pirzolası muhteşem, fıstıklı baklava ise efsane. Tavsiye ederim.", "approved": True},
    {"name": "Zeynep A.", "rating": 5, "comment": "Künefe ve Türk kahvesi kombinasyonu unutulmazdı. Tekrar geleceğim.", "approved": True},
]


async def seed_admin() -> None:
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "name": "Admin",
            "role": "admin",
            "created_at": now_iso(),
        })
        logger.info("Admin seeded: %s", ADMIN_EMAIL)
    else:
        if not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
            await db.users.update_one({"email": ADMIN_EMAIL}, {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}})
            logger.info("Admin password updated for %s", ADMIN_EMAIL)


async def seed_initial_data() -> None:
    if await db.menu.count_documents({}) == 0:
        for it in SEED_MENU:
            obj = MenuItem(**it)
            await db.menu.insert_one(obj.model_dump())
        logger.info("Seeded %d menu items", len(SEED_MENU))
    if await db.gallery.count_documents({}) == 0:
        for it in SEED_GALLERY:
            obj = GalleryImage(**it)
            await db.gallery.insert_one(obj.model_dump())
        logger.info("Seeded %d gallery items", len(SEED_GALLERY))
    if await db.reviews.count_documents({}) == 0:
        for it in SEED_REVIEWS:
            obj = Review(**it)
            await db.reviews.insert_one(obj.model_dump())
        logger.info("Seeded %d reviews", len(SEED_REVIEWS))
    if await db.settings.count_documents({}) == 0:
        await db.settings.insert_one(Settings().model_dump())


@app.on_event("startup")
async def on_startup() -> None:
    await db.users.create_index("email", unique=True)
    await db.menu.create_index("category")
    await db.reservations.create_index("created_at")
    await seed_admin()
    await seed_initial_data()


@app.on_event("shutdown")
async def on_shutdown() -> None:
    client.close()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=False,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
