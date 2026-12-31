import { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Database,
  Table2,
  TrendingUp,
  Calculator,
  Activity,
  BarChart3,
  BrainCircuit,
  Sparkles
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import ReactMarkdown from 'react-markdown';

function DataUpload({
  data,
  setData,
  columns,
  setColumns,
  aiAnalysis,
  setAiAnalysis,
  correlations,
  setCorrelations,
  productPerformance,
  setProductPerformance
}) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedMetric, setSelectedMetric] = useState('');

  // AI states
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  
  const parseNumber = (value) => {
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : null;
    }

    if (typeof value !== 'string' || !value.trim()) return null;

    const cleaned = value.trim().replace(/,/g, '');

    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;

    const number = Number(cleaned);
    return Number.isFinite(number) ? number : null;
  };

  const handleFileUpload = async (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    const extension = selectedFile.name.split('.').pop().toLowerCase();

if (!['csv', 'xlsx', 'xls'].includes(extension)) {
  setError('Please upload a CSV or Excel file.');
  event.target.value = '';
  return;
}

setError('');
setAiError('');
setAiAnalysis('');
setCorrelations({});
setProductPerformance(null);
setLoading(true);
setData([]);
setColumns([]);
setFile(null);
setSelectedMetric('');

    try {

      const buffer = await selectedFile.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });

      if (!workbook.SheetNames.length) {
        throw new Error('No worksheet found in this file.');
      }

      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

      const rows = XLSX.utils.sheet_to_json(firstSheet, {
        defval: ''
      });

      if (rows.length === 0) {
        throw new Error('The selected file contains no data.');
      }

      const detectedColumns = Object.keys(rows[0]);

      if (detectedColumns.length === 0) {
        throw new Error('No column headings were found.');
      }

      setFile(selectedFile);
      setColumns(detectedColumns);
      setData(rows);
    } catch (err) {
      setError(err.message || 'Unable to read this file.');
    } finally {
      setLoading(false);
      event.target.value = '';
    }
  };

  const dateColumnNames = [
    'date', 'datetime', 'timestamp', 'time',
    'orderdate', 'createdat', 'updatedat',
    'transactiondate', 'salesdate'
  ];

  const identifierColumnNames = [
    'id', 'transactionid', 'customerid', 'productid',
    'orderid', 'employeeid', 'serialnumber',
    'phonenumber', 'mobile'
  ];

  const normalizeColumn = (column) =>
    String(column).toLowerCase().replace(/[^a-z]/g, '');

  // Detect numeric business metrics, excluding dates and identifier fields.
  const numericColumns = columns.filter((column) => {
    const normalized = normalizeColumn(column);

    if (
      dateColumnNames.includes(normalized) ||
      identifierColumnNames.includes(normalized) ||
      normalized.endsWith('id')
    ) {
      return false;
    }

    const values = data
      .map((row) => parseNumber(row[column]))
      .filter((value) => value !== null);

    return values.length > 0 && values.length / data.length >= 0.8;
  });

  // Prefer a meaningful business metric instead of choosing the first number column.
  const preferredMetrics = ['totalamount', 'revenue', 'sales', 'profit'];

  const activeMetric = numericColumns.includes(selectedMetric)
    ? selectedMetric
    : numericColumns.find((column) =>
        preferredMetrics.includes(normalizeColumn(column))
      ) || numericColumns[0] || '';

  const metricValues = activeMetric
    ? data
        .map((row) => parseNumber(row[activeMetric]))
        .filter((value) => value !== null)
    : [];

  const total = metricValues.reduce((sum, value) => sum + value, 0);
  const average = metricValues.length ? total / metricValues.length : 0;
  const minimum = metricValues.length ? Math.min(...metricValues) : 0;
  const maximum = metricValues.length ? Math.max(...metricValues) : 0;

  const missingCells = columns.reduce((count, column) => {
    return count + data.filter((row) => {
      const value = row[column];
      return value === '' || value === null || value === undefined;
    }).length;
  }, 0);

  const totalCells = data.length * columns.length;
  const missingPercentage = totalCells
    ? (missingCells / totalCells) * 100
    : 0;

  // Prefer product/category labels for the chart; never use IDs or dates as labels.
  const preferredCategories = [
    'productcategory', 'product', 'category', 'productname', 'itemname'
  ];

  const categoryColumn =
    columns.find((column) =>
      preferredCategories.includes(normalizeColumn(column))
    ) ||
    columns.find((column) => {
      const normalized = normalizeColumn(column);
      return (
        !numericColumns.includes(column) &&
        !dateColumnNames.includes(normalized) &&
        !identifierColumnNames.includes(normalized) &&
        !normalized.endsWith('id')
      );
    }) || '';

  // Aggregate the selected metric by category (e.g. Total Amount by Product Category).
  const groupedData = new Map();

  if (activeMetric && categoryColumn) {
    data.forEach((row) => {
      const category = String(row[categoryColumn] ?? '').trim();
      const value = parseNumber(row[activeMetric]);

      if (!category || value === null) return;
      groupedData.set(category, (groupedData.get(category) || 0) + value);
    });
  }

  const chartData = Array.from(groupedData, ([name, value]) => ({
    name,
    value
  })).sort((a, b) => b.value - a.value);

  const insights = [];

  if (data.length > 0) {
    insights.push(
      `Your dataset contains ${data.length.toLocaleString()} records and ${columns.length} columns.`
    );

    insights.push(
      `${numericColumns.length} numeric column(s) were detected.`
    );

    insights.push(
      missingCells === 0
        ? 'No missing cells were detected.'
        : `${missingCells} missing cells were detected (${missingPercentage.toFixed(2)}%).`
    );

    if (activeMetric) {
      insights.push(
        `${activeMetric} has an average of ${average.toFixed(2)}, ranging from ${minimum.toFixed(2)} to ${maximum.toFixed(2)}.`
      );
    }
  }

  // Generate an AI analysis using local Qwen through Flask.
  
  const handleAIAnalysis = async () => {
    if (!data.length) {
      setAiError('Please upload a dataset first.');
      return;
    }

    setAiLoading(true);
    setAiError('');
    setAiAnalysis('');

    try {
      const response = await fetch(
        'https://itzash1.pythonanywhere.com/api/ai/analyze',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ rows: data })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'AI analysis failed.');
      }

      setAiAnalysis(result.analysis);
      setCorrelations(result.statistical_results?.correlations || {});
      setProductPerformance(result.product_performance || null);
      console.log("CORRELATION DATA:", result.statistical_results?.correlations);
    } catch (err) {
      setAiError(err.message || 'Unable to connect to backend.');
    } finally {
      setAiLoading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    setData([]);
    setColumns([]);
    setSelectedMetric('');
    setError('');
    setAiError('');
    setAiAnalysis('');
    setCorrelations({});
    setProductPerformance(null);
  };

  const formatNumber = (number) =>
    Number(number).toLocaleString(undefined, {
      maximumFractionDigits: 2
    });

  return (
    <div className="upload-page">
      <div className="page-header">
        <div>
          <h1>Data Upload</h1>
          <p>Import your business dataset and explore real data insights.</p>
        </div>
      </div>

      
<div className="upload-card hunter-upload-card">
  <div className="hunter-upload-glow" />

  <div className="upload-icon hunter-upload-icon">
    <Upload size={32} />
  </div>

  <h2>Upload your dataset</h2>
  {error && (
  <div className="ai-error-message">
    <AlertCircle size={19} />
    {error}
  </div>
)}
  <p>Import your business data and unlock powerful insights.</p>

  <label className="upload-button hunter-upload-button">
    <Upload size={19} />
    {loading ? 'Processing Dataset...' : 'Choose Dataset'}
    <input
      type="file"
      accept=".csv,.xlsx,.xls,.txt"
      onChange={handleFileUpload}
      disabled={loading}
      hidden
    />
  </label>

  <div className="hunter-format-list">
    <span>CSV</span>
    <span>XLSX</span>
    <span>XLS</span>
  </div>

  <p className="hunter-upload-note">
    Supported business dataset formats
  </p>
</div>

      

      {data.length > 0 && (

        <div className="dataset-info">
          <div className="dataset-file">
            <div className="file-icon">
              <FileSpreadsheet size={23} />
            </div>
            <div>
              <h3>{file?.name || 'Uploaded business dataset'}</h3>
<p>{file ? `${(file.size / 1024).toFixed(2)} KB` : `${data.length} records loaded`}</p>
            </div>
          </div>

          <div className="dataset-status">
            <CheckCircle2 size={18} />
            Dataset loaded
          </div>

          <button className="remove-file" onClick={removeFile}>
            <Trash2 size={17} />
          </button>
        </div>
      )}

      {data.length > 0 && (
        <>
          <div className="dataset-stats">
            <div className="dataset-stat">
              <Database size={20} />
              <div>
                <span>Total Rows</span>
                <h2>{data.length.toLocaleString()}</h2>
              </div>
            </div>

            <div className="dataset-stat">
              <Table2 size={20} />
              <div>
                <span>Total Columns</span>
                <h2>{columns.length}</h2>
              </div>
            </div>

            <div className="dataset-stat">
              <Activity size={20} />
              <div>
                <span>Numeric Columns</span>
                <h2>{numericColumns.length}</h2>
              </div>
            </div>

            <div className="dataset-stat">
              <AlertCircle size={20} />
              <div>
                <span>Missing Cells</span>
                <h2>{missingCells.toLocaleString()}</h2>
              </div>
            </div>
          </div>

          <div className="columns-card">
            <h3>Detected Columns</h3>
            <div className="column-list">
              {columns.map((column, index) => (
                <span className="column-tag" key={index}>
                  {column}
                </span>
              ))}
            </div>
          </div>

          <div className="analysis-card">
            <div className="analysis-heading">
              <div>
                <h3>
                  <Calculator size={19} />
                  Statistical Analysis
                </h3>
                <p>Calculated from your uploaded dataset</p>
              </div>

              {numericColumns.length > 0 && (
                <select
                  value={activeMetric}
                  onChange={(event) => setSelectedMetric(event.target.value)}
                  className="metric-select"
                >
                  {numericColumns.map((column) => (
                    <option key={column} value={column}>
                      {column}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {numericColumns.length > 0 ? (
              <div className="analysis-grid">
                <div className="analysis-metric">
                  <span>Total / Sum</span>
                  <h2>{formatNumber(total)}</h2>
                </div>

                <div className="analysis-metric">
                  <span>Average</span>
                  <h2>{formatNumber(average)}</h2>
                </div>

                <div className="analysis-metric">
                  <span>Minimum</span>
                  <h2>{formatNumber(minimum)}</h2>
                </div>

                <div className="analysis-metric">
                  <span>Maximum</span>
                  <h2>{formatNumber(maximum)}</h2>
                </div>
              </div>
            ) : (
              <p className="analysis-empty">
                No numeric columns found.
              </p>
            )}
          </div>

          {numericColumns.length > 0 && (
            <div className="analysis-card">
              <div className="analysis-heading">
                <div>
                  <h3>
                    <BarChart3 size={19} />
                    Automatic Data Visualization
                  </h3>
                  <p>{activeMetric} grouped by {categoryColumn || 'category'}</p>
                </div>
              </div>

              <div className="analysis-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#26364b" />
                    <XAxis dataKey="name" stroke="#8491a5" tick={{ fontSize: 12 }} interval={0} />
                    <YAxis stroke="#8491a5" tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        background: '#111c2b',
                        border: '1px solid #2878ed',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                    />
                    <Bar dataKey="value" fill="#3988ff" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="analysis-card">
            <h3>
              <TrendingUp size={19} />
              Automatic Data Insights
            </h3>

            <div className="insights-list">
              {insights.map((insight, index) => (
                <div className="insight-item" key={index}>
                  <CheckCircle2 size={17} />
                  <p>{insight}</p>
                </div>
              ))}
            </div>
          </div>
        
          {/* AI Insights section */}
          <div className="ai-insights-card">
            <div className="ai-insights-header">
              <div className="ai-title">
                <div className="ai-icon">
                  <BrainCircuit size={25} />
                </div>
                <div>
                  <h3>DataMind AI Insights</h3>
                  <p>Powered by local Qwen 2.5 3B</p>
                </div>
              </div>

              <span className="ai-offline-badge">
                <span className="ai-status-dot" />
                Offline AI
              </span>
            </div>

            <p className="ai-description">
              Let AI examine your dataset, identify important patterns,
              explain possible problems and suggest useful recommendations.
            </p>

            <button
              className="ai-generate-button"
              onClick={handleAIAnalysis}
              disabled={aiLoading}
            >
              {aiLoading ? (
                <>
                  <Activity size={19} />
                  Analyzing your dataset...
                </>
              ) : (
                <>
                  <Sparkles size={19} />
                  Generate AI Insights
                </>
              )}
            </button>

            {aiLoading && (
              <div className="ai-loading-message">
                <div className="ai-loading-bar" />
                Qwen AI is analyzing your dataset. This may take a moment.
              </div>
            )}

            {aiError && (
              <div className="ai-error-message">
                <AlertCircle size={19} />
                {aiError}
              </div>
            )}

            {aiAnalysis && (
              <div className="ai-result">
                <div className="ai-result-heading">
                  <Sparkles size={19} />
                  <h4>AI Analysis Results</h4>
                </div>
                <div className="ai-result-content">
                 <ReactMarkdown>
                  {aiAnalysis}
                 </ReactMarkdown>
                </div>
                <p className="ai-result-footer">
                  Generated locally using Qwen 2.5 3B · Your request was
                  processed through your local Ollama service.
                </p>
              </div>
            )}
          </div>
          {/* Correlation Dashboard */}
<div className="analysis-card">
  <h3>
    <Activity size={19} />
    Correlation Analysis
  </h3>

  <p>Relationships calculated directly by Python</p>

  {Object.keys(correlations).length > 0 ? (
    <div className="correlation-grid">
      {Object.entries(correlations).flatMap(([column, related]) =>
        Object.entries(related)
          .filter(([other]) => column < other)
          .map(([other, result]) => (
            <div className="correlation-item" key={`${column}-${other}`}>
              <h4>{column} × {other}</h4>
              <h2>
                {result.value === null
                  ? 'N/A'
                  : Number(result.value).toFixed(4)}
              </h2>
              <p>{result.strength} {result.direction}</p>
            </div>
          ))
      )}
    </div>
  ) : (
    <p>Generate AI Insights to view correlation results.</p>
  )}
</div>
          <div className="preview-card">
            <div className="preview-heading">
              <div>
                <h3>Dataset Preview</h3>
                <p>Showing first 10 rows</p>
              </div>
              <span>{data.length} records</span>
            </div>

            <div className="table-scroll">
              <table className="data-preview-table">
                <thead>
                  <tr>
                    {columns.map((column, index) => (
                      <th key={index}>{column}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {data.slice(0, 10).map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {columns.map((column, colIndex) => (
                        <td key={colIndex}>
                          {dateColumnNames.includes(normalizeColumn(column)) &&
                          typeof row[column] === 'number'
                            ? XLSX.SSF.format('yyyy-mm-dd', row[column])
                            : String(row[column] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
                    {productPerformance?.available && (
            <div className="analysis-card">
              <h3>Product Performance Analysis</h3>
              <p>Business performance grouped by product.</p>

              <div className="stats-grid">
                <div className="stat-card">
                  <h4>Top Sales Product</h4>
                  <p>{productPerformance.highest_sales_product}</p>
                </div>

                <div className="stat-card">
                  <h4>Top Revenue Product</h4>
                  <p>{productPerformance.highest_revenue_product}</p>
                </div>

                <div className="stat-card">
                  <h4>Top Profit Product</h4>
                  <p>{productPerformance.highest_profit_product}</p>
                </div>
              </div>

              <div className="table-scroll">
                <table className="data-preview-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Total Sales</th>
                      <th>Total Revenue</th>
                      <th>Total Profit</th>
                      <th>Records</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productPerformance.products.map((product, index) => (
                      <tr key={index}>
                        <td>{product.Product}</td>
                        <td>{product.total_sales}</td>
                        <td>{product.total_revenue}</td>
                        <td>{product.total_profit}</td>
                        <td>{product.records}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
        </div>
  );
}

export default DataUpload;
