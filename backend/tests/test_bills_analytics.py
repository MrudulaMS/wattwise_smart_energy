def test_health_endpoint(client):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "wattwise-api"


def test_monthly_bills_crud_and_duplicate_protection(client, user_a_headers, user_b_headers):
    b1 = client.post(
        "/api/bills",
        headers=user_a_headers,
        json={
            "billing_month": "2026-09",
            "units_consumed": 400,
            "actual_bill_amount": 3200,
            "notes": "September bill",
        },
    )
    assert b1.status_code == 201

    b2 = client.post(
        "/api/bills",
        headers=user_a_headers,
        json={
            "billing_month": "2026-10",
            "units_consumed": 360,
            "actual_bill_amount": 2850,
        },
    )
    assert b2.status_code == 201
    assert b2.json()["usage_change_percent"] == -10.0

    # Duplicate month for same user is rejected cleanly
    dup = client.post(
        "/api/bills",
        headers=user_a_headers,
        json={
            "billing_month": "2026-10",
            "units_consumed": 370,
            "actual_bill_amount": 2900,
        },
    )
    assert dup.status_code == 409

    # User B can still add 2026-10 for their own account
    b_other = client.post(
        "/api/bills",
        headers=user_b_headers,
        json={
            "billing_month": "2026-10",
            "units_consumed": 200,
            "actual_bill_amount": 1500,
        },
    )
    assert b_other.status_code == 201

    # User A cannot delete User B's bill
    assert (
        client.delete(f"/api/bills/{b_other.json()['id']}", headers=user_a_headers).status_code
        == 404
    )


def test_readings_analytics_and_recommendations(client, user_a_headers):
    room = client.post(
        "/api/rooms",
        headers=user_a_headers,
        json={"room_name": "Living Room", "room_type": "Living Room"},
    ).json()

    app = client.post(
        "/api/appliances",
        headers=user_a_headers,
        json={
            "room_id": room["id"],
            "appliance_name": "Living Room AC",
            "appliance_type": "AC",
            "rated_power_watts": 1500,
            "estimated_hours_per_day": 6,
            "estimated_days_per_month": 30,
            "is_enabled": True,
        },
    ).json()

    # Log manual readings
    r1 = client.post(
        "/api/readings",
        headers=user_a_headers,
        json={
            "room_id": room["id"],
            "appliance_id": app["id"],
            "consumption_kwh": 12.5,
            "reading_date": "2026-11-28",
            "source": "manual_entry",
        },
    )
    assert r1.status_code == 201

    r2 = client.post(
        "/api/readings",
        headers=user_a_headers,
        json={
            "room_id": room["id"],
            "consumption_kwh": 10.5,
            "reading_date": "2026-11-29",
            "source": "manual_entry",
        },
    )
    assert r2.status_code == 201

    overview = client.get(
        "/api/analytics/overview?start_date=2026-11-28&end_date=2026-11-29",
        headers=user_a_headers,
    )
    assert overview.status_code == 200
    ov = overview.json()
    assert ov["total_recorded_kwh"] == 23.0
    assert ov["total_estimated_appliance_kwh"] == 270.0
    assert ov["daily_average_kwh"] == 11.5
    assert ov["room_count"] == 1
    assert ov["appliance_count"] == 1

    trend = client.get("/api/analytics/consumption?period=daily", headers=user_a_headers)
    assert trend.status_code == 200
    assert len(trend.json()) == 2

    tips = client.get("/api/recommendations", headers=user_a_headers)
    assert tips.status_code == 200
    assert len(tips.json()) >= 1
