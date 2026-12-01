def test_local_signup_login_and_profile_update(client):
    signup = client.post(
        "/api/auth/signup",
        json={
            "email": "student@college.edu",
            "password": "password123",
            "display_name": "Riya Patel",
        },
    )
    assert signup.status_code == 201
    token = signup.json()["access_token"]
    assert signup.json()["profile"]["display_name"] == "Riya Patel"

    # Duplicate email blocked
    dup = client.post(
        "/api/auth/signup",
        json={
            "email": "student@college.edu",
            "password": "password123",
            "display_name": "Riya",
        },
    )
    assert dup.status_code == 409

    # Login with wrong password fails
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "student@college.edu", "password": "wrongpassword"},
    )
    assert bad_login.status_code == 401

    # Login succeeds and returns valid bearer token
    login = client.post(
        "/api/auth/login",
        json={"email": "student@college.edu", "password": "password123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # Update profile
    upd = client.put(
        "/api/profile",
        headers=headers,
        json={"default_rate_per_unit": 8.5, "household_members": 4},
    )
    assert upd.status_code == 200
    assert upd.json()["default_rate_per_unit"] == 8.5
    assert upd.json()["household_members"] == 4

    # Starter home template works once, rejects second duplicate call
    starter = client.post("/api/setup/starter-home", headers=headers)
    assert starter.status_code == 200
    assert starter.json()["rooms_created"] == 4

    starter_dup = client.post("/api/setup/starter-home", headers=headers)
    assert starter_dup.status_code == 409
    assert token != ""


def test_invalid_token_and_malformed_uuid_return_clean_errors(client, user_a_headers):
    bad_auth = client.get(
        "/api/rooms",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert bad_auth.status_code == 401

    bad_uuid = client.get("/api/appliances/not-a-valid-uuid", headers=user_a_headers)
    assert bad_uuid.status_code == 422


def test_production_mode_strips_localhost_cors_and_disables_local_auth():
    from app.core.config import Settings

    prod = Settings(
        ENVIRONMENT="production",
        ENABLE_LOCAL_DEV_AUTH=True,
        SUPABASE_URL="https://demo.supabase.co",
        CORS_ORIGINS="http://localhost:5173,https://wattwise.vercel.app/",
    )
    assert prod.auth_mode == "supabase"
    assert prod.cors_origin_list == ["https://wattwise.vercel.app"]

    prod_unconfigured = Settings(
        ENVIRONMENT="production",
        ENABLE_LOCAL_DEV_AUTH=True,
        SUPABASE_URL="",
        SUPABASE_JWT_SECRET="",
    )
    assert prod_unconfigured.auth_mode == "unconfigured"


