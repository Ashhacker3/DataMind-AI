from ml_prediction import (
    predict_without_date,
    predict_with_date
)

# Test 1: Dataset without date
business_data = [
    {"Advertising": 100, "Customers": 20, "Sales": 200},
    {"Advertising": 120, "Customers": 25, "Sales": 240},
    {"Advertising": 140, "Customers": 30, "Sales": 280},
    {"Advertising": 160, "Customers": 35, "Sales": 320},
    {"Advertising": 180, "Customers": 40, "Sales": 360},
    {"Advertising": 200, "Customers": 45, "Sales": 400},
    {"Advertising": 220, "Customers": 50, "Sales": 440},
    {"Advertising": 240, "Customers": 55, "Sales": 480},
    {"Advertising": 260, "Customers": 60, "Sales": 520},
    {"Advertising": 280, "Customers": 65, "Sales": 560},
    {"Advertising": 300, "Customers": 70, "Sales": 600},
    {"Advertising": 320, "Customers": 75, "Sales": 640}
]

print("TEST 1: WITHOUT DATE")
print(predict_without_date(business_data, "Sales"))


# Test 2: Dataset with date
date_data = [
    {"Date": f"2026-01-{day:02d}", "Sales": 100 + day * 10}
    for day in range(1, 16)
]

print("\nTEST 2: WITH DATE")
print(predict_with_date(date_data, "Sales", "Date", periods=3))
