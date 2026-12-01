def test_predict_bill_calculation(client, user_a_headers):
    res = client.post(
        "/api/predict",
        headers=user_a_headers,
        json={
            "monthly_units": 300,
            "billing_days": 30,
            "rate_per_unit": 8.0,
            "fixed_charge": 120.0,
            "previous_month_units": 250,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["estimated_energy_charge"] == 2400.0
    assert data["estimated_total_bill"] == 2520.0
    assert data["daily_average_units"] == 10.0
    assert data["daily_average_cost"] == 84.0
    assert data["usage_change_percent"] == 20.0
    assert data["id"] is not None
    assert len(data["tips"]) >= 2


def test_predict_zero_consumption_and_zero_previous(client, user_a_headers):
    res = client.post(
        "/api/predict",
        headers=user_a_headers,
        json={
            "monthly_units": 0,
            "billing_days": 30,
            "rate_per_unit": 7.5,
            "fixed_charge": 50.0,
            "previous_month_units": 0,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["estimated_energy_charge"] == 0.0
    assert data["estimated_total_bill"] == 50.0
    assert data["daily_average_units"] == 0.0
    # Zero previous_month_units must NOT cause division by zero
    assert data["usage_change_percent"] is None


def test_predict_validation_rejects_negative_and_invalid_days(client, user_a_headers):
    neg_units = client.post(
        "/api/predict",
        headers=user_a_headers,
        json={"monthly_units": -10, "billing_days": 30, "rate_per_unit": 7.5},
    )
    assert neg_units.status_code == 422

    neg_rate = client.post(
        "/api/predict",
        headers=user_a_headers,
        json={"monthly_units": 100, "billing_days": 30, "rate_per_unit": -2.0},
    )
    assert neg_rate.status_code == 422

    neg_fixed = client.post(
        "/api/predict",
        headers=user_a_headers,
        json={
            "monthly_units": 100,
            "billing_days": 30,
            "rate_per_unit": 7.5,
            "fixed_charge": -5.0,
        },
    )
    assert neg_fixed.status_code == 422

    zero_days = client.post(
        "/api/predict",
        headers=user_a_headers,
        json={"monthly_units": 100, "billing_days": 0, "rate_per_unit": 7.5},
    )
    assert zero_days.status_code == 422

    too_many_days = client.post(
        "/api/predict",
        headers=user_a_headers,
        json={"monthly_units": 100, "billing_days": 400, "rate_per_unit": 7.5},
    )
    assert too_many_days.status_code == 422


def test_predict_requires_authentication(client):
    res = client.post(
        "/api/predict",
        json={"monthly_units": 200, "billing_days": 30, "rate_per_unit": 7.5},
    )
    assert res.status_code == 401
