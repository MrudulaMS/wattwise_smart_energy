def test_room_and_appliance_formula_and_crud(client, user_a_headers):
    # Update profile rate to 8.0 for deterministic cost check
    prof = client.put(
        "/api/profile",
        headers=user_a_headers,
        json={"default_rate_per_unit": 8.0, "household_members": 3},
    )
    assert prof.status_code == 200

    # Create Room
    room_res = client.post(
        "/api/rooms",
        headers=user_a_headers,
        json={"room_name": "Master Bedroom", "room_type": "Bedroom"},
    )
    assert room_res.status_code == 201
    room = room_res.json()
    assert room["room_name"] == "Master Bedroom"
    assert room["appliance_count"] == 0

    # Create Appliance: 1500W * 4h/day * 30 days / 1000 = 180 kWh => ₹1440 at ₹8/unit
    app_res = client.post(
        "/api/appliances",
        headers=user_a_headers,
        json={
            "room_id": room["id"],
            "appliance_name": "Inverter AC",
            "appliance_type": "AC",
            "rated_power_watts": 1500,
            "estimated_hours_per_day": 4,
            "estimated_days_per_month": 30,
            "is_enabled": True,
        },
    )
    assert app_res.status_code == 201
    app_data = app_res.json()
    assert app_data["estimated_monthly_kwh"] == 180.0
    assert app_data["estimated_monthly_cost_inr"] == 1440.0

    # Verify Room Summary reflects appliance
    rooms_list = client.get("/api/rooms", headers=user_a_headers)
    assert rooms_list.status_code == 200
    rooms_json = rooms_list.json()
    assert len(rooms_json) == 1
    assert rooms_json[0]["appliance_count"] == 1
    assert rooms_json[0]["estimated_monthly_kwh"] == 180.0
    assert rooms_json[0]["estimated_monthly_cost_inr"] == 1440.0

    # Toggle appliance off -> estimated usage drops to 0
    upd_res = client.put(
        f"/api/appliances/{app_data['id']}",
        headers=user_a_headers,
        json={"is_enabled": False},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["estimated_monthly_kwh"] == 0.0

    # Delete appliance & room
    del_app = client.delete(f"/api/appliances/{app_data['id']}", headers=user_a_headers)
    assert del_app.status_code == 204
    del_room = client.delete(f"/api/rooms/{room['id']}", headers=user_a_headers)
    assert del_room.status_code == 204


def test_user_data_isolation(client, user_a_headers, user_b_headers):
    # User A creates a room and appliance
    room_a = client.post(
        "/api/rooms",
        headers=user_a_headers,
        json={"room_name": "A Living", "room_type": "Living Room"},
    ).json()
    app_a = client.post(
        "/api/appliances",
        headers=user_a_headers,
        json={
            "room_id": room_a["id"],
            "appliance_name": "A TV",
            "appliance_type": "Television",
            "rated_power_watts": 120,
            "estimated_hours_per_day": 4,
            "estimated_days_per_month": 30,
            "is_enabled": True,
        },
    ).json()

    # User B cannot see User A's rooms or appliances
    assert client.get("/api/rooms", headers=user_b_headers).json() == []
    assert client.get("/api/appliances", headers=user_b_headers).json() == []

    # User B cannot read, update, or delete User A's appliance or room
    assert client.get(f"/api/appliances/{app_a['id']}", headers=user_b_headers).status_code == 404
    assert (
        client.put(
            f"/api/appliances/{app_a['id']}",
            headers=user_b_headers,
            json={"appliance_name": "Hacked"},
        ).status_code
        == 404
    )
    assert client.delete(f"/api/rooms/{room_a['id']}", headers=user_b_headers).status_code == 404

    # User B cannot attach an appliance to User A's room
    cross_room = client.post(
        "/api/appliances",
        headers=user_b_headers,
        json={
            "room_id": room_a["id"],
            "appliance_name": "Sneaky Fan",
            "appliance_type": "Ceiling Fan",
            "rated_power_watts": 45,
            "estimated_hours_per_day": 5,
            "estimated_days_per_month": 30,
        },
    )
    assert cross_room.status_code == 404
