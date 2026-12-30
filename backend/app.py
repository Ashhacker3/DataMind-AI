from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import pandas as pd
import numpy as np
from scipy.stats import shapiro
import re

from ml_prediction import (
    predict_without_date,
    predict_with_date
)

app = Flask(__name__)
CORS(app)

OLLAMA_URL = "http://localhost:11434/api/chat"
MODEL = "qwen2.5:3b"


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online",
        "message": "DataMind AI backend is running"
    })


# --------------------------------------------------
# MACHINE LEARNING PREDICTION
# --------------------------------------------------

@app.route("/api/ml/predict", methods=["POST"])
def ml_predict():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "error": "Request data is required."
            }), 400

        rows = data.get("rows")
        target_column = data.get("target_column")
        date_column = data.get("date_column")
        periods = data.get("periods", 3)

        if not isinstance(rows, list) or not rows:
            return jsonify({
                "success": False,
                "error": "Valid dataset rows are required."
            }), 400

        if not target_column:
            return jsonify({
                "success": False,
                "error": "Target column is required."
            }), 400

        if date_column:
            result = predict_with_date(
                rows,
                target_column,
                date_column,
                periods
            )
        else:
            input_features = data.get("input_features")

            result = predict_without_date(
                rows,
                target_column,
                input_features
            )

        return jsonify(result), 200

    except (ValueError, TypeError) as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception as error:
        print("AI Analysis Error:", error)
        return jsonify({
           "success": False,
           "error": "AI analysis failed. Please try again."
        }), 500

# --------------------------------------------------
# COMMON COLUMN NORMALIZATION
# --------------------------------------------------

def normalize_column(column):
    return re.sub(
        r"[^a-z0-9]",
        "",
        str(column).lower()
    )


# --------------------------------------------------
# DATASET PROFILE DETECTION
# --------------------------------------------------

def detect_dataset_profile(rows):

    df = pd.DataFrame(rows)

    if df.empty:
        raise ValueError("Dataset is empty.")

    date_keywords = {
        "date", "datetime", "timestamp",
        "orderdate", "createdat", "updatedat",
        "transactiondate", "salesdate",
        "deliverydate", "shipdate"
    }

    id_keywords = {
        "id", "customerid", "productid",
        "orderid", "employeeid", "transactionid",
        "serialnumber", "phonenumber",
        "mobile", "postalcode", "zipcode"
    }

    metric_aliases = {
        "revenue": {
            "revenue", "totalrevenue",
            "salesrevenue", "totalamount",
            "grossrevenue"
        },
        "sales": {
            "sales", "totalsales",
            "unitsold", "unitssold",
            "quantity", "qty"
        },
        "profit": {
            "profit", "netprofit", "grossprofit"
        },
        "cost": {
            "cost", "totalcost", "unitcost",
            "costprice", "expense", "expenses"
        },
        "marketing_spend": {
            "advertising", "adspend",
            "marketingcost", "marketingspend",
            "advertisingcost"
        },
        "inventory": {
            "stock", "inventory",
            "stockquantity", "inventoryquantity"
        },
        "price": {
            "price", "unitprice",
            "priceperunit", "sellingprice"
        }
    }

    date_columns = []
    identifier_columns = []
    numeric_columns = []
    categorical_columns = []
    business_metrics = {}

    for column in df.columns:

        name = normalize_column(column)
        values = df[column]

        non_empty = (
            values.notna()
            & (values.astype(str).str.strip() != "")
        )

        non_empty_count = int(non_empty.sum())

        if non_empty_count == 0:
            categorical_columns.append(str(column))
            continue

        is_identifier = (
            name in id_keywords
            or name.endswith("id")
            or name.startswith("id")
            or name in {
                "phone", "mobile",
                "zipcode", "postalcode"
            }
        )

        if is_identifier:
            identifier_columns.append(str(column))
            continue

        is_date = (
            name in date_keywords
            or name.endswith("date")
            or name.endswith("datetime")
            or name.endswith("timestamp")
        )

        if (
            not is_date
            and pd.api.types.is_datetime64_any_dtype(values)
        ):
            is_date = True

        if not is_date:
            sample = values[non_empty].astype(str).head(100)

            if len(sample) > 0:
                parsed = pd.to_datetime(
                    sample,
                    errors="coerce",
                    format="mixed"
                )

                is_date = parsed.notna().mean() >= 0.8

        if is_date:
            date_columns.append(str(column))
            continue

        converted = pd.to_numeric(
            values.astype(str).str.replace(
                ",", "", regex=False
            ),
            errors="coerce"
        )

        valid_count = int(converted.notna().sum())

        if valid_count / non_empty_count >= 0.8:
            numeric_columns.append(str(column))
        else:
            categorical_columns.append(str(column))

    for metric, aliases in metric_aliases.items():

        matches = [
            str(column)
            for column in numeric_columns
            if normalize_column(column) in aliases
        ]

        if matches:
            business_metrics[metric] = matches

    product_aliases = {
        "product", "productname",
        "item", "itemname",
        "productcategory", "category",
        "subcategory"
    }

    product_columns = [
        str(column)
        for column in categorical_columns
        if normalize_column(column) in product_aliases
    ]

    return {
        "total_rows": int(len(df)),
        "total_columns": int(len(df.columns)),
        "numeric_columns": numeric_columns,
        "categorical_columns": categorical_columns,
        "date_columns": date_columns,
        "identifier_columns": identifier_columns,
        "business_metrics": business_metrics,
        "product_columns": product_columns
    }


# --------------------------------------------------
# STATISTICAL ANALYSIS
# --------------------------------------------------

def calculate_statistics(rows):

    df = pd.DataFrame(rows)

    if df.empty:
        raise ValueError("Dataset is empty.")

    date_keywords = {
        "date", "datetime", "timestamp",
        "orderdate", "createdat", "updatedat",
        "transactiondate", "salesdate",
        "deliverydate", "shipdate"
    }

    id_keywords = {
        "id", "customerid", "productid",
        "orderid", "employeeid", "transactionid",
        "serialnumber", "phonenumber",
        "mobile", "zipcode", "postalcode"
    }

    date_columns = []
    excluded_columns = []
    numeric_data = {}

    for column in df.columns:

        normalized = normalize_column(column)
        original = str(column)

        is_identifier = (
            normalized in id_keywords
            or normalized.endswith("id")
            or normalized.startswith("id")
            or normalized in {
                "phone", "mobile",
                "zipcode", "postalcode"
            }
        )

        if is_identifier:
            excluded_columns.append(original)
            continue

        is_date = (
            normalized in date_keywords
            or normalized.endswith("date")
            or normalized.endswith("datetime")
            or normalized.endswith("timestamp")
        )

        if (
            not is_date
            and pd.api.types.is_datetime64_any_dtype(df[column])
        ):
            is_date = True

        if (
            not is_date
            and not pd.api.types.is_numeric_dtype(df[column])
        ):
            non_empty_dates = (
                df[column]
                .dropna()
                .astype(str)
                .str.strip()
            )

            if len(non_empty_dates) > 0:
                parsed_dates = pd.to_datetime(
                    non_empty_dates,
                    errors="coerce",
                    format="mixed"
                )

                is_date = (
                    parsed_dates.notna().mean() >= 0.80
                )

        if is_date:
            date_columns.append(original)
            continue

        converted = pd.to_numeric(
            df[column].astype(str).str.replace(
                ",", "", regex=False
            ),
            errors="coerce"
        )

        non_empty = (
            df[column].notna()
            & (df[column].astype(str).str.strip() != "")
        )

        non_empty_count = int(non_empty.sum())
        valid_count = int(converted.notna().sum())

        if (
            non_empty_count > 0
            and valid_count > 0
            and valid_count / non_empty_count >= 0.80
        ):
            numeric_data[original] = converted

    numeric_df = pd.DataFrame(numeric_data)

    categorical_columns = [
        str(column)
        for column in df.columns
        if str(column) not in numeric_df.columns
        and str(column) not in excluded_columns
        and str(column) not in date_columns
    ]

    # Missing values

    missing_values = {
        str(column): int(
            df[column].isna().sum()
            + (
                df[column].astype(str).str.strip() == ""
            ).sum()
        )
        for column in df.columns
    }

    # Descriptive statistics and IQR outliers

    statistics = {}

    for column in numeric_df.columns:

        series = numeric_df[column].dropna()

        if series.empty:
            continue

        q1 = float(series.quantile(0.25))
        q3 = float(series.quantile(0.75))
        iqr = q3 - q1

        lower_bound = q1 - 1.5 * iqr
        upper_bound = q3 + 1.5 * iqr

        outlier_count = int(
            (
                (series < lower_bound)
                | (series > upper_bound)
            ).sum()
        )

        normality = {
            "test": "Shapiro-Wilk",
            "statistic": None,
            "p_value": None,
            "is_normal": None,
            "interpretation": "Insufficient data"
        }

        if len(series) >= 3 and series.nunique() > 1:

            test_data = series

            if len(test_data) > 5000:
                test_data = test_data.sample(
                    n=5000,
                    random_state=42
                )

            try:
                test_result = shapiro(test_data)
                p_value = float(test_result.pvalue)

                normality = {
                    "test": "Shapiro-Wilk",
                    "statistic": float(test_result.statistic),
                    "p_value": p_value,
                    "is_normal": bool(p_value > 0.05),
                    "interpretation": (
                        "Insufficient evidence to reject normality"
                        if p_value > 0.05
                        else "Evidence against normality"
                    )
                }

            except Exception:
                pass

        statistics[str(column)] = {
            "count": int(series.count()),
            "sum": float(series.sum()),
            "mean": float(series.mean()),
            "median": float(series.median()),
            "std": (
                float(series.std())
                if len(series) > 1 else 0
            ),
            "minimum": float(series.min()),
            "q1": q1,
            "q3": q3,
            "maximum": float(series.max()),
            "outlier_count": outlier_count,
            "normality": normality
        }

    # Pearson correlation

    correlations = {}

    if len(numeric_df.columns) >= 2:

        correlation_df = numeric_df.corr(
            method="pearson"
        )

        for column in correlation_df.columns:

            correlations[str(column)] = {}

            for other, value in correlation_df[column].items():

                if pd.isna(value):
                    correlations[str(column)][str(other)] = {
                        "value": None,
                        "strength": "Not available",
                        "direction": "Not available"
                    }
                    continue

                value = round(float(value), 4)
                absolute_value = abs(value)

                if absolute_value < 0.20:
                    strength = "Very weak"
                elif absolute_value < 0.40:
                    strength = "Weak"
                elif absolute_value < 0.60:
                    strength = "Moderate"
                elif absolute_value < 0.80:
                    strength = "Strong"
                else:
                    strength = "Very strong"

                direction = (
                    "Positive" if value > 0
                    else "Negative" if value < 0
                    else "No direction"
                )

                correlations[str(column)][str(other)] = {
                    "value": value,
                    "strength": strength,
                    "direction": direction
                }

    return {
        "total_rows": int(len(df)),
        "total_columns": int(len(df.columns)),
        "numeric_columns": list(numeric_df.columns),
        "categorical_columns": categorical_columns,
        "date_columns": date_columns,
        "excluded_columns": excluded_columns,
        "missing_values": missing_values,
        "total_missing_values": int(sum(missing_values.values())),
        "statistics": statistics,
        "correlations": correlations
    }


# --------------------------------------------------
# PRODUCT PERFORMANCE
# --------------------------------------------------

def calculate_product_performance(rows):

    df = pd.DataFrame(rows)

    required_columns = [
        "Product", "Sales", "Revenue", "Profit"
    ]

    if not all(
        column in df.columns
        for column in required_columns
    ):
        return {
            "available": False,
            "message": (
                "Product, Sales, Revenue and Profit "
                "columns are required."
            )
        }

    for column in ["Sales", "Revenue", "Profit"]:

        df[column] = pd.to_numeric(
            df[column].astype(str).str.replace(
                ",", "", regex=False
            ),
            errors="coerce"
        )

    df["Product"] = df["Product"].astype(str).str.strip()

    df = df.dropna(
        subset=["Sales", "Revenue", "Profit"]
    )

    df = df[df["Product"] != ""]

    if df.empty:
        return {
            "available": False,
            "message": "No valid product data available."
        }

    grouped = df.groupby("Product").agg(
        total_sales=("Sales", "sum"),
        total_revenue=("Revenue", "sum"),
        total_profit=("Profit", "sum"),
        records=("Product", "count")
    ).reset_index()

    return {
        "available": True,
        "products": grouped.to_dict(orient="records"),
        "highest_sales_product": grouped.loc[
            grouped["total_sales"].idxmax(), "Product"
        ],
        "highest_revenue_product": grouped.loc[
            grouped["total_revenue"].idxmax(), "Product"
        ],
        "highest_profit_product": grouped.loc[
            grouped["total_profit"].idxmax(), "Product"
        ]
    }


# --------------------------------------------------
# REPORT SECTION GENERATION
# --------------------------------------------------

def generate_correlation_report(results):

    lines = []

    correlations = results.get("correlations", {})

    for column, related in correlations.items():

        for other, details in related.items():

            if column >= other:
                continue

            value = details.get("value")

            if value is None:
                continue

            lines.append(
                f"- {column} × {other}: "
                f"{value:.4f} — "
                f"{details.get('strength')} "
                f"{details.get('direction')}"
            )

    if not lines:
        return "Not enough numeric data to calculate correlations."

    return "\n".join(lines)


def generate_statistics_report(results):

    lines = [
        "# 2. Statistical Findings",
        "Verified values calculated directly using Python:"
    ]

    for column, stats in results.get("statistics", {}).items():

        lines.append(
            f"- **{column}**: "
            f"Average = {stats['mean']:.2f}, "
            f"Median = {stats['median']:.2f}, "
            f"Minimum = {stats['minimum']:.2f}, "
            f"Maximum = {stats['maximum']:.2f}, "
            f"Outliers = {stats['outlier_count']}."
        )

    if not results.get("statistics"):
        lines.append("No numeric business metrics are available.")

    return "\n".join(lines)


def generate_outlier_report(results):

    lines = [
        "# 4. Outlier Analysis",
        "Outliers are identified using the Interquartile Range (IQR) method."
    ]

    statistics = results.get("statistics", {})

    if not statistics:
        lines.append("No numeric columns are available for outlier analysis.")
        return "\n".join(lines)

    for column, stats in statistics.items():

        count = stats.get("outlier_count", 0)

        lines.append(
            f"- **{column}**: {count} outliers detected."
        )

        if count == 0:
            lines.append(
                "  No values were identified outside the IQR limits. "
                "This does not mean that all business risks are absent."
            )

    return "\n".join(lines)


def generate_data_quality_report(results, profile):

    total_rows = results["total_rows"]
    total_columns = results["total_columns"]
    missing = results["total_missing_values"]

    lines = [
        "# 5. Data Quality",
        f"- **Records:** {total_rows}",
        f"- **Columns:** {total_columns}",
        f"- **Missing values:** {missing}",
        f"- **Numeric columns:** "
        f"{', '.join(results['numeric_columns']) or 'None'}",
        f"- **Categorical columns:** "
        f"{', '.join(results['categorical_columns']) or 'None'}",
        f"- **Date columns:** "
        f"{', '.join(profile['date_columns']) or 'None'}",
        f"- **Identifier columns:** "
        f"{', '.join(profile['identifier_columns']) or 'None'}"
    ]

    if missing == 0:
        lines.append("- No missing values were detected.")
    else:
        lines.append(
            "- Review missing values before making business decisions."
        )

    if total_rows < 30:
        lines.append(
            f"- Small sample warning: only {total_rows} records "
            "are available. Interpret statistical findings cautiously."
        )

    lines.append(
        "- Data quality also depends on accuracy, consistency, "
        "and whether important business information is available."
    )

    return "\n".join(lines)


def generate_recommendations(results, profile):

    lines = [
        "# 6. Recommendations",
        "Practical suggestions based on the available dataset:"
    ]

    correlations = results.get("correlations", {})
    recommendations = []

    for column, related in correlations.items():

        for other, details in related.items():

            if column >= other:
                continue

            value = details.get("value")

            if value is None:
                continue

            strength = details.get("strength", "")

            # Do not create recommendations from very weak relationships.
            if abs(value) < 0.40:
                continue

            recommendations.append(
                f"- **Review {column} and {other}:** "
                f"They show a {strength.lower()} "
                f"{details.get('direction', '').lower()} association "
                f"(r = {value:.4f}). Compare these metrics across "
                "products, categories, or time periods where the data "
                "allows. This relationship does not prove causation."
            )

    if recommendations:
        lines.extend(recommendations[:3])

    else:
        lines.append(
            "- No strong business relationships were identified "
            "from the available numeric columns. Additional relevant "
            "business data may help identify useful patterns."
        )

    if "profit" not in profile.get("business_metrics", {}):
        lines.append(
            "- Profit information is not available. Add a verified "
            "Profit column to analyze business profitability."
        )

    if results["total_rows"] < 30:
        lines.append(
            "- Collect more records to improve the reliability "
            "of future analysis."
        )

    lines.append(
        "Use these findings as investigation opportunities, "
        "not guaranteed business outcomes."
    )

    return "\n".join(lines)


# --------------------------------------------------
# AI BUSINESS DATA ANALYSIS
# --------------------------------------------------

@app.route("/api/ai/analyze", methods=["POST"])
def analyze_data():

    try:

        body = request.get_json(silent=True) or {}
        rows = body.get("rows")

        if not isinstance(rows, list) or not rows:
            return jsonify({
                "success": False,
                "error": "Please upload a dataset containing rows."
            }), 400

        if len(rows) > 20000:
            return jsonify({
                "success": False,
                "error": "Dataset is too large. Maximum 20,000 rows."
            }), 400

        if not all(isinstance(row, dict) for row in rows):
            return jsonify({
                "success": False,
                "error": "Invalid dataset format."
            }), 400

        if len(rows) * max(len(rows[0]), 1) > 500000:
            return jsonify({
                "success": False,
                "error": "Dataset has too many cells to analyze."
            }), 400

        # Detect dataset structure.
        dataset_profile = detect_dataset_profile(rows)

        # Calculate verified statistics.
        results = calculate_statistics(rows)

        # Product performance.
        product_performance = calculate_product_performance(rows)

        print("NUMERIC COLUMNS:", results["numeric_columns"])
        print("DATE COLUMNS:", results["date_columns"])
        print("CORRELATION COLUMNS:", list(results["correlations"].keys()))

        # Build Python-verified reports.
        correlation_report = generate_correlation_report(results)

        dataset_overview = (
            "# 1. Dataset Overview\n"
            f"The dataset contains {results['total_rows']} records "
            f"and {results['total_columns']} columns.\n\n"
            f"Numeric columns: "
            f"{', '.join(results['numeric_columns']) or 'None'}.\n\n"
            f"Categorical columns: "
            f"{', '.join(results['categorical_columns']) or 'None'}.\n\n"
            f"Date columns: "
            f"{', '.join(results['date_columns']) or 'None'}.\n\n"
            f"Identifier columns: "
            f"{', '.join(dataset_profile['identifier_columns']) or 'None'}.\n\n"
            f"Total missing values: {results['total_missing_values']}."
        )

        statistics_report = generate_statistics_report(results)
        outlier_report = generate_outlier_report(results)

        data_quality_report = generate_data_quality_report(
            results,
            dataset_profile
        )

        recommendation_report = generate_recommendations(
            results,
            dataset_profile
        )

        # Data supplied to local AI.
        analysis_input = {
            "dataset_profile": dataset_profile,
            "verified_statistics": results
        }

        prompt = f"""
You are DataMind AI, a professional business intelligence analyst.

Explain the supplied business dataset in simple language
that an ordinary business owner can understand.

Python has already calculated all statistics.
Python is the source of truth.

STRICT RULES:

1. Never invent or alter numbers.
2. Never invent columns, products, customers or business trends.
3. Never invent currency symbols or currency units.
4. Never treat identifiers or dates as business metrics.
5. Do not assume Total Amount means Profit.
6. Do not assume Quantity means Revenue.
7. Do not claim correlation proves causation.
8. Do not describe very weak relationships as important discoveries.
9. Do not claim that a business action will guarantee improvement.
10. Do not call a dataset small unless it has fewer than 30 records.
11. Use original column names.
12. Do not invent missing business information.
13. Explain findings in clear and simple language.
14. Avoid unnecessary academic terminology.
15. Do not repeat statistical values unnecessarily.

REPORT FORMAT:

# 1. Dataset Overview

Write a short business summary using the actual dataset profile.

# 2. Statistical Findings

Write a simple explanation of available numeric business metrics.
Python will replace this section with verified values.

# 3. Correlation Analysis

Do not write any correlation findings.
Python will insert the verified correlation results.

# 4. Outlier Analysis

Do not write outlier counts.
Python will insert verified IQR results.

# 5. Data Quality

Write a short explanation of data quality.
Python will replace this section with verified information.

# 6. Recommendations

Suggest cautious, useful business actions based only on the available data.
Python will replace this section with verified recommendations.

IMPORTANT:
Do not add additional headings.
Do not add a second correlation section.
Do not add a conclusion after section 6.

VERIFIED PYTHON RESULTS:

{analysis_input}

VERIFIED CORRELATIONS:

{correlation_report}
"""

        # Call local Ollama model.
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": MODEL,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are DataMind AI. "
                            "Explain business data carefully. "
                            "Never invent verified statistics."
                        )
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                "stream": False,
                "options": {
                    "temperature": 0.1
                }
            },
            timeout=180
        )

        response.raise_for_status()

        result = response.json()
        ai_analysis = result["message"]["content"]

        # Replace sections using Python-verified content.
        # This guarantees that displayed numbers are not invented by AI.

        sections = [
            (
                r"(?ms)^# 1\.\s*Dataset Overview\b.*?(?=^# 2\.\s*Statistical Findings\b)",
                dataset_overview
            ),
            (
                r"(?ms)^# 2\.\s*Statistical Findings\b.*?(?=^# 3\.\s*Correlation Analysis\b)",
                statistics_report
            ),
            (
                r"(?ms)^# 3\.\s*Correlation Analysis\b.*?(?=^# 4\.\s*Outlier Analysis\b)",
                "# 3. Correlation Analysis\n"
                "Relationships calculated directly using Python:\n\n"
                + correlation_report
            ),
            (
                r"(?ms)^# 4\.\s*Outlier Analysis\b.*?(?=^# 5\.\s*Data Quality\b)",
                outlier_report
            ),
            (
                r"(?ms)^# 5\.\s*Data Quality\b.*?(?=^# 6\.\s*Recommendations\b)",
                data_quality_report
            ),
            (
                r"(?ms)^# 6\.\s*Recommendations\b.*\Z",
                recommendation_report
            )
        ]

        for pattern, replacement in sections:

            updated_analysis, count = re.subn(
                pattern,
                lambda match, value=replacement: value + "\n\n",
                ai_analysis,
                count=1
            )

            if count == 0:
                raise ValueError(
                    "AI report format did not contain the expected section. "
                    "Please generate insights again."
                )

            ai_analysis = updated_analysis
        return jsonify({
            "success": True,
            "analysis": ai_analysis,
            "model": MODEL,
            "statistical_results": results,
            "dataset_profile": dataset_profile,
            "product_performance": product_performance
        })

    except requests.exceptions.ConnectionError:
        return jsonify({
            "success": False,
            "error": "Ollama is not running. Please start Ollama."
        }), 503

    except requests.exceptions.Timeout:
        return jsonify({
            "success": False,
            "error": "AI response timed out. Try again."
        }), 504

    except requests.exceptions.RequestException as error:
        print("AI Request Error:", error)
        return jsonify({
            "success": False,
            "error": "AI service request failed. Please try again."
        }), 502

    except Exception as error:
        print("AI Analysis Error:", error)
        return jsonify({
            "success": False,
            "error": "AI analysis failed. Please try again."
        }), 500
# --------------------------------------------------
# RUN BACKEND
# --------------------------------------------------

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
