from uuid import UUID

from app.config import settings

try:
    from supabase import Client, create_client
except ImportError:  # pragma: no cover
    Client = None  # type: ignore[misc, assignment]
    create_client = None  # type: ignore[misc, assignment]


def get_supabase_admin() -> "Client | None":
    """service_role 키로 동작하는 관리자 클라이언트를 만든다. 설정이 없으면 None."""
    if create_client is None or not settings.supabase_enabled:
        return None
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


def create_auth_user(email: str, password: str, name: str | None) -> UUID:
    """Supabase Auth에 유저를 만들고 그 id를 반환한다. 이 id가 `public.users.id`가 된다."""
    client = get_supabase_admin()
    if client is None:
        raise RuntimeError("Supabase admin client is not configured")

    response = client.auth.admin.create_user(
        {
            "email": email,
            "password": password,
            "email_confirm": True,
            "user_metadata": {"name": name} if name else {},
        }
    )
    if response.user is None or response.user.id is None:
        raise RuntimeError("Supabase did not return a user id")
    return UUID(str(response.user.id))


def delete_auth_user(user_id: UUID) -> None:
    """Supabase Auth 계정을 삭제한다. 관리자 설정이 없으면 아무 것도 하지 않는다."""
    client = get_supabase_admin()
    if client is None:
        return
    client.auth.admin.delete_user(str(user_id))
