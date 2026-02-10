from supabase import create_client, Client
from app.config import settings


def get_supabase_client() -> Client:
    return create_client(settings.supabase_url, settings.supabase_key)


# Singleton client for reuse
supabase: Client = get_supabase_client()
