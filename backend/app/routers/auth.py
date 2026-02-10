from fastapi import APIRouter, HTTPException, Depends
from app.models.schemas import UserCreate, Token
from app.services.supabase import supabase


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register")
async def register(user: UserCreate):
    """Register a new user."""
    try:
        response = supabase.auth.sign_up({
            "email": user.email,
            "password": user.password,
        })

        if response.user is None:
            raise HTTPException(status_code=400, detail="Registration failed")

        return {"message": "Registration successful. Please check your email to verify."}

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/login", response_model=Token)
async def login(user: UserCreate):
    """Authenticate user and return access token."""
    try:
        response = supabase.auth.sign_in_with_password({
            "email": user.email,
            "password": user.password,
        })

        if response.session is None:
            raise HTTPException(status_code=401, detail="Invalid credentials")

        return Token(access_token=response.session.access_token)

    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))
