
import pandas as pd
import numpy as np

from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.impute import SimpleImputer
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


def prepare_target(rows, target_column):
    df = pd.DataFrame(rows)

    if target_column not in df.columns:
        raise ValueError("Selected target column was not found.")

    df[target_column] = pd.to_numeric(
        df[target_column].astype(str).str.replace(",", "", regex=False),
        errors="coerce"
    )

    df = df.dropna(subset=[target_column])

    if len(df) < 10:
        raise ValueError("At least 10 valid records are required.")

    return df


def evaluate_model(model, X_test, y_test):
    predictions = model.predict(X_test)
    

    rmse = float(np.sqrt(mean_squared_error(y_test, predictions)))

    return {
        "mae": round(float(mean_absolute_error(y_test, predictions)), 2),
        "rmse": round(rmse, 2),
        "r2_score": round(float(r2_score(y_test, predictions)), 4)
    }


# METHOD 1: Dataset without a date column
def predict_without_date(rows, target_column, input_features=None):

    df = prepare_target(rows, target_column)

    X = df.drop(columns=[target_column])
    y = df[target_column]

    if input_features is not None and not isinstance(input_features, dict):
        raise ValueError("Input features must be provided as a dictionary.")

    if input_features is not None and not input_features:
        raise ValueError("Please enter at least one input feature.")

    # Remove columns that cannot be used as model inputs.
    usable_columns = [
        column for column in X.columns
        if X[column].notna().any()
    ]

    X = X[usable_columns]
    if input_features is not None:
        selected_columns = list(input_features.keys())

        invalid_columns = [
            column for column in selected_columns
            if column not in X.columns
        ]

        if invalid_columns:
            raise ValueError(
                "Invalid input features: " + ", ".join(invalid_columns)
            )

        X = X[selected_columns]
        usable_columns = selected_columns

    if X.empty:
        raise ValueError("No usable input features were found.")

    numeric_columns = X.select_dtypes(
        include=["number"]
    ).columns.tolist()

    categorical_columns = [
        column for column in X.columns
        if column not in numeric_columns
    ]

    transformers = []

    if numeric_columns:
        numeric_pipeline = Pipeline([
            ("imputer", SimpleImputer(strategy="median"))
        ])

        transformers.append(
            ("numeric", numeric_pipeline, numeric_columns)
        )

    if categorical_columns:
        categorical_pipeline = Pipeline([
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore"))
        ])

        transformers.append(
            ("categorical", categorical_pipeline, categorical_columns)
        )

    preprocessing = ColumnTransformer(transformers)

    model = Pipeline([
        ("preprocessing", preprocessing),
        ("regressor", RandomForestRegressor(
            n_estimators=100,
            random_state=42
        ))
    ])

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model.fit(X_train, y_train)

    metrics = evaluate_model(model, X_test, y_test)
    print("Regression Metrics:", metrics)
    predicted_value = None

    if input_features is not None:
        prediction_input = pd.DataFrame(
            [input_features],
            columns=X.columns
        )

        for column in numeric_columns:
            prediction_input[column] = pd.to_numeric(
                prediction_input[column].astype(str).str.replace(",", ""),
                errors="coerce"
            )

            if prediction_input[column].isna().any():
                raise ValueError(
                    f"Please enter a valid number for {column}."
                )

        model.fit(X, y)
        predicted_value = float(model.predict(prediction_input)[0])
        print("Training Records:", len(X_train))
        print("Testing Records:", len(X_test))
    return {
        "success": True,
        "method": "Random Forest Regression",
        "target": target_column,
        "training_records": len(X_train),
        "testing_records": len(X_test),
        "metrics": metrics,
        "predicted_value": predicted_value,
        "message": (
            "Predictions are estimates based on the supplied "
            "business features. They are not guaranteed future outcomes."
        )
    }



# METHOD 2: Dataset with a date column
def predict_with_date(rows, target_column, date_column, periods=3):

    df = prepare_target(rows, target_column)

    if date_column not in df.columns:
        raise ValueError("Selected date column was not found.")

    # Convert Excel serial dates or normal date strings.
    date_values = df[date_column]

    numeric_dates = pd.to_numeric(
        date_values,
        errors="coerce"
    )

    if numeric_dates.notna().mean() >= 0.8:
        df[date_column] = pd.to_datetime(
            numeric_dates,
            unit="D",
            origin="1899-12-30",
            errors="coerce"
        )
    else:
        df[date_column] = pd.to_datetime(
            date_values,
            errors="coerce",
            format="mixed"
        )

    df = df.dropna(subset=[date_column])

    # Aggregate transaction values by date.
    time_data = (
        df.groupby(date_column)[target_column]
        .sum()
        .sort_index()
    )

    if len(time_data) < 10:
        raise ValueError(
            "At least 10 distinct dates are required for forecasting."
        )

    if not 1 <= periods <= 12:
        raise ValueError("Forecast periods must be between 1 and 12.")

    values = time_data.to_numpy(dtype=float)

    lag = 3

    X = []
    y = []

    for i in range(lag, len(values)):
        X.append(values[i-lag:i])
        y.append(values[i])

    X = np.asarray(X)
    y = np.asarray(y)

    split_index = int(len(X) * 0.8)

    if split_index < 3 or len(X) - split_index < 2:
        raise ValueError(
            "Not enough historical records for reliable model evaluation."
        )

    X_train = X[:split_index]
    X_test = X[split_index:]
    y_train = y[:split_index]
    y_test = y[split_index:]

        # Linear Regression model evaluation
    model = LinearRegression()
    model.fit(X_train, y_train)

    metrics = evaluate_model(model, X_test, y_test)
    print("Prediction Metrics:", metrics)

    # Naive baseline model evaluation
    baseline_predictions = X_test[:, -1]

    baseline_metrics = {
        "mae": round(
            float(mean_absolute_error(y_test, baseline_predictions)), 2
        ),
        "rmse": round(
            float(np.sqrt(mean_squared_error(y_test, baseline_predictions))), 2
        ),
        "r2_score": round(
            float(r2_score(y_test, baseline_predictions)), 4
        )
    }

    metrics["baseline"] = baseline_metrics 

    # Train final model on all historical observations.
    model.fit(X, y)

    history = list(values)
    predictions = []

    for _ in range(periods):
        features = np.array(
            history[-lag:]
        ).reshape(1, -1)

        prediction = float(model.predict(features)[0])

        prediction = max(0, prediction)

        predictions.append(prediction)
        history.append(prediction)

    # Estimate future date intervals.
    date_differences = (
        time_data.index.to_series()
        .diff()
        .dropna()
    )

    median_days = max(
        1,
        int(
            date_differences.dt.total_seconds().median() / 86400
        )
    )

    last_date = time_data.index[-1]
    

    forecast = []

    for i, prediction in enumerate(predictions, start=1):

        future_date = last_date + pd.Timedelta(
            days=median_days * i
        )

        forecast.append({
            "date": future_date.strftime("%Y-%m-%d"),
            "predicted_value": round(prediction, 2)
        })

    return {
        "success": True,
        "method": "Date-based Time Series Forecasting",
        "target": target_column,
        "date_column": date_column,
        "historical_records": len(time_data),
        "metrics": metrics,
        "forecast": forecast,
        "message": (
            "Forecasts are estimates based on historical values. "
            "They do not guarantee future business performance."
        )
    }
