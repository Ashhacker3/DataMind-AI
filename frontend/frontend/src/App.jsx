import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import LoginPage from './LoginPage'
import './Login.css'
import {
  LayoutDashboard, ChartNoAxesCombined, Package, BrainCircuit,
  FileBarChart, Settings, Search, Bell, Plus, ArrowUpRight,
  ArrowDownRight, DollarSign, ShoppingCart, Users, Wallet,
  MoreHorizontal, Download, Sparkles, Menu, X, ChevronDown,
  TrendingUp, TrendingDown, Upload, FileSpreadsheet, Lightbulb,
  Target, Boxes, CalendarDays
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts'
import './App.css'
import DataUpload from './DataUpload'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Data Upload', icon: Upload },
  { label: 'Analytics', icon: ChartNoAxesCombined },
  { label: 'Products', icon: Package },
  { label: 'AI Predictions', icon: BrainCircuit },
  { label: 'Reports', icon: FileBarChart },
]

// Common helpers
const normalizeColumn = (column) =>
  column.toLowerCase().replace(/[_\s-]/g, '')

const findColumn = (columns, aliases) =>
  columns.find(column => aliases.includes(normalizeColumn(column)))

const getNumber = (row, column) => {
  if (!column) return null

  const value = Number(
    String(row[column] ?? '').replace(/,/g, '')
  )

  return Number.isFinite(value) ? value : 0
}

const formatValue = (value) =>
  value === null || value === undefined
    ? 'Not available'
    : Number(value).toLocaleString('en-IN', {
        maximumFractionDigits: 2
      })

function PageTitle({ title, description, action }) {
  return (
    <section className="welcome-row">
      <div>
        <div className="eyebrow">
          <span className="live-dot" /> DATAMIND AI PLATFORM
        </div>
        <h1>{title}</h1>
        <p className="page-subtitle">{description}</p>
      </div>
      {action && <div className="header-buttons">{action}</div>}
    </section>
  )
}

function StatCard({
  title, value, change, icon: Icon,
  positive = true, note = 'vs. previous period'
}) {
  return (
    <motion.article
      className="stat-card"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="stat-top">
        <span>{title}</span>
        <div className="stat-icon"><Icon size={19} /></div>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-bottom">
        <span className={`change ${positive ? 'positive' : 'negative'}`}>
          {positive
            ? <ArrowUpRight size={14} />
            : <ArrowDownRight size={14} />}
          {change}
        </span>
        <span className="stat-note">{note}</span>
      </div>
    </motion.article>
  )
}

// Overview Page
function OverviewPage({ setActivePage, uploadedData, uploadedColumns }) {
  const revenueColumn = findColumn(uploadedColumns, [
    'revenue', 'totalamount', 'salesamount', 'amount'
  ])

  const profitColumn = findColumn(uploadedColumns, [
    'profit', 'netprofit'
  ])

  const salesColumn = findColumn(uploadedColumns, [
    'sales', 'quantity', 'unitssold', 'units'
  ])

  const productColumn = findColumn(uploadedColumns, [
    'product', 'productname', 'item', 'itemname',
    'productcategory', 'category'
  ])

  const getTotal = (column) => {
    if (!column || !uploadedData.length) return null

    return uploadedData.reduce(
      (total, row) => total + (getNumber(row, column) ?? 0),
      0
    )
  }

  const revenue = getTotal(revenueColumn)
  const profit = getTotal(profitColumn)
  const sales = getTotal(salesColumn)

  const profitMargin =
    revenue !== null && revenue > 0 && profit !== null
      ? ((profit / revenue) * 100).toFixed(2)
      : null

  const stats = [
    {
      title: 'Total Revenue',
      value: formatValue(revenue),
      change: revenueColumn || 'Column unavailable',
      icon: DollarSign,
      note: 'Calculated from uploaded data'
    },
    {
      title: 'Net Profit',
      value: formatValue(profit),
      change: profitColumn || 'Column unavailable',
      icon: Wallet,
      note: 'Calculated from uploaded data'
    },
    {
      title: 'Total Sales / Quantity',
      value: formatValue(sales),
      change: salesColumn || 'Column unavailable',
      icon: ShoppingCart,
      note: 'Calculated from uploaded data'
    },
    {
      title: 'Profit Margin',
      value: profitMargin === null ? 'Not available' : `${profitMargin}%`,
      change: 'Calculated margin',
      icon: TrendingUp,
      note: 'Profit / Revenue'
    }
  ]

  const overviewProductData = productColumn
    ? Object.values(
        uploadedData.reduce((groups, row) => {
          const name = String(row[productColumn] || 'Unknown')

          if (!groups[name]) {
            groups[name] = { name, revenue: 0, profit: 0 }
          }

          groups[name].revenue += getNumber(row, revenueColumn) ?? 0
          groups[name].profit += getNumber(row, profitColumn) ?? 0

          return groups
        }, {})
      )
    : []

  const hasChartData =
    overviewProductData.length > 0 &&
    (revenueColumn || profitColumn)

  return (
    <>
      <PageTitle
        title="Good morning, Admin"
        description="Here's what's happening with your business today."
        action={
          <>
            <button className="secondary-button">
              <Download size={16} /> Export
            </button>
            <button
              className="primary-button"
              onClick={() => setActivePage('Analytics')}
            >
              <Plus size={17} /> New analysis
            </button>
          </>
        }
      />

      <section className="insight-banner">
        <div className="insight-symbol"><Sparkles size={22} /></div>
        <div className="insight-copy">
          <strong>Your business at a glance</strong>
          <p>
            Your business dataset is connected. Explore your revenue, profit,
            product performance and AI-powered business insights.
          </p>
        </div>
        <button onClick={() => setActivePage('AI Predictions')}>
          Explore insights <ArrowUpRight size={16} />
        </button>
      </section>

      <section className="section-heading">
        <div>
          <h2>Performance overview</h2>
          <p>Track your key business metrics</p>
        </div>
        <span className="period-select">
          <CalendarDays size={15} /> Uploaded dataset
        </span>
      </section>

      <section className="stats-grid">
        {stats.map(item => <StatCard key={item.title} {...item} />)}
      </section>

      <section className="analytics-grid">
        <article className="panel chart-panel">
          <div className="panel-header">
            <div>
              <h3>Product / Category Performance</h3>
              <p>Financial performance from uploaded dataset</p>
            </div>
          </div>

          {hasChartData ? (
            <>
              <div className="chart-legend">
                {revenueColumn && (
                  <span><i className="legend-revenue" /> Revenue</span>
                )}
                {profitColumn && (
                  <span><i className="legend-profit" /> Profit</span>
                )}
              </div>

              <div className="chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overviewProductData}>
                    <CartesianGrid
                      stroke="#202b3b"
                      strokeDasharray="4 5"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#8491a5', fontSize: 11 }}
                    />
                    <YAxis tick={{ fill: '#8491a5', fontSize: 11 }} />
                    <Tooltip />
                    {revenueColumn && (
                      <Bar dataKey="revenue" name="Revenue" fill="#3988ff" />
                    )}
                    {profitColumn && (
                      <Bar dataKey="profit" name="Profit" fill="#20c997" />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <p className="page-subtitle">
              Product/category and revenue or profit columns are needed
              to display this chart.
            </p>
          )}
        </article>

        <article className="panel ai-panel">
          <div className="ai-panel-heading">
            <div className="ai-heading-icon">
              <BrainCircuit size={20} />
            </div>
            <span>AI BUSINESS INSIGHT</span>
            <span className="beta-tag">PREVIEW</span>
          </div>
          <h3>Discover your next opportunity.</h3>
          <p>
            Connect your business dataset to let DataMind AI identify trends,
            forecast performance and recommend actions.
          </p>
          <div className="ai-feature">
            <span><ChartNoAxesCombined size={16} /></span>
            Sales trend analysis
          </div>
          <div className="ai-feature">
            <span><BrainCircuit size={16} /></span>
            Predictive intelligence
          </div>
          <div className="ai-feature">
            <span><Sparkles size={16} /></span>
            Profit optimization ideas
          </div>
          <button
            className="ai-action"
            onClick={() => setActivePage('AI Predictions')}
          >
            Explore AI assistant <ArrowUpRight size={16} />
          </button>
        </article>
      </section>

      <Transactions
        data={overviewProductData}
        hasRevenue={Boolean(revenueColumn)}
        hasProfit={Boolean(profitColumn)}
      />
    </>
  )
}

function Transactions({ data, hasRevenue, hasProfit }) {
  return (
    <section className="panel transactions-panel">
      <div className="panel-header">
        <div>
          <h3>Uploaded product performance</h3>
          <p>Product revenue and profit from your dataset</p>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>PRODUCT / CATEGORY</th>
              {hasRevenue && <th>REVENUE</th>}
              {hasProfit && <th>PROFIT</th>}
            </tr>
          </thead>
          <tbody>
            {data.length > 0 ? (
              data.map(item => (
                <tr key={item.name}>
                  <td className="product-name">{item.name}</td>
                  {hasRevenue && (
                    <td className="amount">{formatValue(item.revenue)}</td>
                  )}
                  {hasProfit && (
                    <td className="positive">{formatValue(item.profit)}</td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3}>
                  Upload a dataset with product/category information to view
                  this table.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// Dynamic Products Page
function ProductsPage({ uploadedData, uploadedColumns }) {
  const productColumn = findColumn(uploadedColumns, [
    'product', 'productname', 'item', 'itemname',
    'productcategory', 'category'
  ])

  const quantityColumn = findColumn(uploadedColumns, [
    'sales', 'quantity', 'unitssold', 'units'
  ])

  const revenueColumn = findColumn(uploadedColumns, [
    'revenue', 'totalamount', 'salesamount', 'amount'
  ])

  const profitColumn = findColumn(uploadedColumns, [
    'profit', 'netprofit'
  ])

  const products = productColumn
    ? Object.values(
        uploadedData.reduce((groups, row) => {
          const name = String(row[productColumn] || 'Unknown')

          if (!groups[name]) {
            groups[name] = {
              name,
              quantity: 0,
              revenue: 0,
              profit: 0,
              records: 0
            }
          }

          groups[name].quantity += getNumber(row, quantityColumn) ?? 0
          groups[name].revenue += getNumber(row, revenueColumn) ?? 0
          groups[name].profit += getNumber(row, profitColumn) ?? 0
          groups[name].records += 1

          return groups
        }, {})
      )
    : []

  const totalProducts = products.length

  const totalQuantity = quantityColumn
    ? products.reduce((total, item) => total + item.quantity, 0)
    : null

  const totalRevenue = revenueColumn
    ? products.reduce((total, item) => total + item.revenue, 0)
    : null

  const totalProfit = profitColumn
    ? products.reduce((total, item) => total + item.profit, 0)
    : null

  const stats = [
    {
      title: 'Total Products / Categories',
      value: productColumn ? formatValue(totalProducts) : 'Unavailable',
      change: productColumn ? 'From uploaded dataset' : 'Product column unavailable',
      icon: Package
    },
    ...(quantityColumn ? [{
      title: 'Total Units Sold',
      value: formatValue(totalQuantity),
      change: quantityColumn,
      icon: ShoppingCart
    }] : []),
    ...(revenueColumn ? [{
      title: 'Total Revenue / Amount',
      value: formatValue(totalRevenue),
      change: revenueColumn,
      icon: DollarSign
    }] : []),
    ...(profitColumn ? [{
      title: 'Total Profit',
      value: formatValue(totalProfit),
      change: profitColumn,
      icon: Wallet
    }] : [])
  ]

  const chartMetric = revenueColumn
    ? 'revenue'
    : quantityColumn
      ? 'quantity'
      : profitColumn
        ? 'profit'
        : null

  const chartLabel = revenueColumn
    ? revenueColumn
    : quantityColumn
      ? quantityColumn
      : profitColumn
        ? profitColumn
        : ''

  return (
    <>
      <PageTitle
        title="Product Intelligence"
        description="Explore product and category performance using your uploaded dataset."
      />

      {uploadedData.length > 0 && (
        <section className="stats-grid">
          {stats.map(item => (
            <StatCard key={item.title} {...item} />
          ))}
        </section>
      )}

      {!uploadedData.length ? (
        <section className="panel">
          <h3>No dataset uploaded</h3>
          <p className="page-subtitle">
            Upload a business dataset to explore product performance.
          </p>
        </section>
      ) : !productColumn ? (
        <section className="panel">
          <h3>Product information unavailable</h3>
          <p className="page-subtitle">
            Your dataset does not contain a recognised product or category
            column. Product-level analysis cannot be generated from the
            available information.
          </p>
        </section>
      ) : (
        <>
          <section className="panel transactions-panel">
            <div className="panel-header">
              <div>
                <h3>Product / Category Performance</h3>
                <p>Grouped using uploaded column: {productColumn}</p>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>PRODUCT / CATEGORY</th>
                    {quantityColumn && <th>{quantityColumn.toUpperCase()}</th>}
                    {revenueColumn && <th>{revenueColumn.toUpperCase()}</th>}
                    {profitColumn && <th>{profitColumn.toUpperCase()}</th>}
                    <th>RECORDS</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(item => (
                    <tr key={item.name}>
                      <td className="product-name">{item.name}</td>
                      {quantityColumn && (
                        <td>{formatValue(item.quantity)}</td>
                      )}
                      {revenueColumn && (
                        <td className="amount">{formatValue(item.revenue)}</td>
                      )}
                      {profitColumn && (
                        <td className="positive">{formatValue(item.profit)}</td>
                      )}
                      <td>{item.records}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {chartMetric && (
            <section className="panel">
              <h3>Product / Category Comparison</h3>
              <p className="page-subtitle">
                {chartLabel} grouped by {productColumn}
              </p>

              <div style={{ height: 300, marginTop: 20 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={products}>
                    <CartesianGrid
                      stroke="#202b3b"
                      strokeDasharray="4 5"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#8491a5', fontSize: 11 }}
                    />
                    <YAxis tick={{ fill: '#8491a5', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        background: '#111c2b',
                        border: '1px solid #28364a'
                      }}
                    />
                    <Bar
                      dataKey={chartMetric}
                      name={chartLabel}
                      fill="#3988ff"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      )}
    </>
  )
}

// Analytics Page
function AnalyticsPage({ uploadedData, uploadedColumns }) {
  const revenueColumn = findColumn(uploadedColumns, [
    'revenue', 'totalamount', 'salesamount', 'amount'
  ])

  const profitColumn = findColumn(uploadedColumns, [
    'profit', 'netprofit'
  ])

  const salesColumn = findColumn(uploadedColumns, [
    'sales', 'quantity', 'unitssold', 'units'
  ])

  const productColumn = findColumn(uploadedColumns, [
    'product', 'productname', 'item', 'itemname',
    'productcategory', 'category'
  ])

  const getTotal = (column) => {
    if (!column || !uploadedData.length) return null

    return uploadedData.reduce(
      (total, row) => total + (getNumber(row, column) ?? 0),
      0
    )
  }

  const revenue = getTotal(revenueColumn)
  const profit = getTotal(profitColumn)
  const sales = getTotal(salesColumn)

  const profitMargin =
    revenue !== null && revenue > 0 && profit !== null
      ? ((profit / revenue) * 100).toFixed(2)
      : null

  const analyticsProductData = productColumn
    ? Object.values(
        uploadedData.reduce((groups, row) => {
          const name = String(row[productColumn] || 'Unknown')

          if (!groups[name]) {
            groups[name] = { name, revenue: 0, profit: 0 }
          }

          groups[name].revenue += getNumber(row, revenueColumn) ?? 0
          groups[name].profit += getNumber(row, profitColumn) ?? 0

          return groups
        }, {})
      )
    : []

  const topRevenueProduct =
    revenueColumn && analyticsProductData.length
      ? [...analyticsProductData].sort(
          (a, b) => b.revenue - a.revenue
        )[0].name
      : 'Not available'

  return (
    <>
      <PageTitle
        title="Business Analytics"
        description="Explore revenue, profit and sales trends from your uploaded dataset."
        action={
          <button className="secondary-button">
            <Download size={16} /> Export analytics
          </button>
        }
      />

      <section className="stats-grid">
        <StatCard
          title="Total Revenue"
          value={formatValue(revenue)}
          change={revenueColumn || 'Column unavailable'}
          icon={DollarSign}
          note="Uploaded dataset"
        />
        <StatCard
          title="Net Profit"
          value={formatValue(profit)}
          change={profitColumn || 'Column unavailable'}
          icon={Wallet}
          note="Uploaded dataset"
        />
        <StatCard
          title="Total Sales / Quantity"
          value={formatValue(sales)}
          change={salesColumn || 'Column unavailable'}
          icon={ShoppingCart}
          note="Uploaded dataset"
        />
        <StatCard
          title="Profit Margin"
          value={profitMargin === null ? 'Not available' : `${profitMargin}%`}
          change="Calculated margin"
          icon={TrendingUp}
          note="Profit / Revenue"
        />
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Product / Category Revenue vs Profit</h3>
            <p>Financial performance from uploaded dataset</p>
          </div>
        </div>

        {productColumn && (revenueColumn || profitColumn) ? (
          <div style={{ height: 330, marginTop: 25 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analyticsProductData}>
                <CartesianGrid
                  stroke="#202b3b"
                  strokeDasharray="4 5"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#8491a5', fontSize: 11 }}
                />
                <YAxis tick={{ fill: '#8491a5', fontSize: 11 }} />
                <Tooltip />
                {revenueColumn && (
                  <Bar dataKey="revenue" name="Revenue" fill="#3988ff" />
                )}
                {profitColumn && (
                  <Bar dataKey="profit" name="Profit" fill="#20c997" />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="page-subtitle">
            A product/category column and revenue or profit column are
            required for this comparison.
          </p>
        )}
      </section>

      <section className="analytics-grid" style={{ marginTop: 18 }}>
        <article className="panel">
          <h3>Business Performance</h3>
          <p className="page-subtitle">
            Calculated from uploaded dataset
          </p>

          <div className="ai-feature">
            <span><TrendingUp size={16} /></span>
            Total Revenue: {formatValue(revenue)}
          </div>
          <div className="ai-feature">
            <span><Wallet size={16} /></span>
            Total Profit: {formatValue(profit)}
          </div>
          <div className="ai-feature">
            <span><Users size={16} /></span>
            Profit Margin: {profitMargin === null
              ? 'Not available'
              : `${profitMargin}%`}
          </div>
          <div className="ai-feature">
            <span><Package size={16} /></span>
            Top Revenue Product: {topRevenueProduct}
          </div>
        </article>

        <article className="panel">
          <h3>Dataset Analysis Summary</h3>
          <p className="page-subtitle">
            All displayed metrics and charts are calculated from your
            uploaded business dataset. Unavailable columns are not
            replaced with sample values.
          </p>
          <div className="ai-feature">
            <span><FileSpreadsheet size={16} /></span>
            Total records: {uploadedData.length.toLocaleString('en-IN')}
          </div>
          <div className="ai-feature">
            <span><Boxes size={16} /></span>
            Total columns: {uploadedColumns.length}
          </div>
        </article>
      </section>
    </>
  )
}

// AI Predictions Page
function PredictionsPage({ uploadedData, uploadedColumns }) {
  const [mode, setMode] = useState('regression')
  const [targetColumn, setTargetColumn] = useState('')
  const [dateColumn, setDateColumn] = useState('')
  const [periods, setPeriods] = useState(3)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [selectedFeatures, setSelectedFeatures] = useState([])
  const [inputValues, setInputValues] = useState({})

 
  const isIdColumn = column =>
    /(^id$|_id$|id$|transaction|customer|product|order|phone|mobile|serial|invoice)/i.test(
      column.toLowerCase().replace(/[\s-]/g, '_')
    );

  const isDateColumn = column => {
    const name = column.toLowerCase();

    if (/date|time|timestamp|year|month/.test(name)) {
      return true;
    }

    const values = uploadedData
      .map(row => row[column])
      .filter(value => value !== '' && value !== null && value !== undefined);

    if (!values.length) return false;

    const dateCount = values.filter(value =>
      !Number.isFinite(Number(String(value).replace(/,/g, ''))) &&
      !Number.isNaN(Date.parse(value))
    ).length;

    return dateCount / values.length >= 0.8;
  };

  const numericColumns = uploadedColumns.filter(column => {
    if (isIdColumn(column) || isDateColumn(column)) return false;

    const values = uploadedData
      .map(row => row[column])
      .filter(value => value !== '' && value !== null && value !== undefined);

    if (!values.length) return false;

    const validCount = values.filter(value =>
      Number.isFinite(Number(String(value).replace(/,/g, '')))
    ).length;

    return validCount / values.length >= 0.8;
  });


  const availableFeatures = uploadedColumns.filter(column =>
    column !== targetColumn &&
    !['id', 'customer_id', 'product_id', 'order_id',
      'transaction_id', 'phone', 'mobile', 'serial_number'
    ].includes(column.toLowerCase())
  )

  const handleModeChange = newMode => {
    setMode(newMode)
    setSelectedFeatures([])
    setInputValues({})
    setDateColumn('')
    setError('')
    setResult(null)
  }

  const handlePrediction = async () => {
    if (!uploadedData.length) {
      setError('Please upload a business dataset first.')
      return
    }

    if (!targetColumn) {
      setError('Please select a target column.')
      return
    }

    if (mode === 'regression') {
      if (!selectedFeatures.length) {
        setError('Please select at least one input feature.')
        return
      }

      const missingInputs = selectedFeatures.filter(
        column => String(inputValues[column] ?? '').trim() === ''
      )

      if (missingInputs.length) {
        setError('Please enter values for all selected features.')
        return
      }
    }

    if (mode === 'forecasting' && !dateColumn) {
      setError('Please select a date column.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const payload = {
        rows: uploadedData,
        target_column: targetColumn,
        ...(mode === 'forecasting'
          ? {
              date_column: dateColumn,
              periods: Number(periods)
            }
          : {
              input_features: Object.fromEntries(
                selectedFeatures.map(column => [
                  column,
                  inputValues[column]
                ])
              )
            })
      }

      const response = await fetch(
        'https://itzash1.pythonanywhere.com/api/ml/predict',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Prediction failed.')
      }

      setResult(data)
    } catch (err) {
      setError(err.message || 'Unable to connect to backend.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageTitle
        title="AI Predictions"
        description="Predict business performance using machine learning."
      />

      {!uploadedData.length && (
        <section className="panel">
          <p>Please upload a business dataset before generating predictions.</p>
        </section>
      )}

      <section className="panel" style={{ marginTop: 20 }}>
        <div style={{ marginBottom: 25 }}>
          <h3>Prediction Configuration</h3>
          <p className="page-subtitle">
            Choose your prediction method and configure your business data.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 15,
          marginBottom: 25
        }}>
          <button
            type="button"
            onClick={() => handleModeChange('regression')}
            style={{
              padding: 20,
              textAlign: 'left',
              borderRadius: 12,
              border: mode === 'regression'
                ? '2px solid #3b82f6'
                : '1px solid #334155',
              background: mode === 'regression'
                ? 'rgba(59,130,246,0.12)'
                : '#111827',
              color: '#fff',
              cursor: 'pointer'
            }}
          >
            <h3>📊 Regression</h3>
            <p style={{ color: '#94a3b8', fontSize: 13 }}>
              Estimate business results using input values.
            </p>
            <strong style={{ color: '#60a5fa' }}>
              {mode === 'regression' ? 'Selected' : 'Select Mode'}
            </strong>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange('forecasting')}
            style={{
              padding: 20,
              textAlign: 'left',
              borderRadius: 12,
              border: mode === 'forecasting'
                ? '2px solid #10b981'
                : '1px solid #334155',
              background: mode === 'forecasting'
                ? 'rgba(16,185,129,0.12)'
                : '#111827',
              color: '#fff',
              cursor: 'pointer'
            }}
          >
            <h3>📈 Time-Series Forecasting</h3>
            <p style={{ color: '#94a3b8', fontSize: 13 }}>
              Estimate future business performance using dates.
            </p>
            <strong style={{ color: '#34d399' }}>
              {mode === 'forecasting' ? 'Selected' : 'Select Mode'}
            </strong>
          </button>
        </div>

        <div style={{ marginBottom: 22 }}>
          <label style={{ display: 'block', marginBottom: 9 }}>
            <strong>Target Column</strong>
          </label>
          <select
            value={targetColumn}
            onChange={e => {
              setTargetColumn(e.target.value)
              setSelectedFeatures([])
              setInputValues({})
              setError('')
              setResult(null)
            }}
            style={{ width: '100%' }}
          >
            <option value="">Select target column</option>
            {numericColumns.map(column => (
              <option key={column} value={column}>{column}</option>
            ))}
          </select>
        </div>

        {mode === 'regression' && targetColumn && (
          <div style={{
            padding: 20,
            borderRadius: 12,
            background: '#111827',
            border: '1px solid #334155',
            marginBottom: 22
          }}>
            <h3>Select Input Features</h3>
            <p className="page-subtitle">
              Select one or more business columns for prediction.
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 12,
              marginTop: 18
            }}>
              {availableFeatures.map(column => (
                <label
                  key={column}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 14,
                    borderRadius: 9,
                    border: selectedFeatures.includes(column)
                      ? '1px solid #3b82f6'
                      : '1px solid #334155',
                    background: selectedFeatures.includes(column)
                      ? 'rgba(59,130,246,0.12)'
                      : '#0f172a',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedFeatures.includes(column)}
                    onChange={e => {
                      setSelectedFeatures(prev =>
                        e.target.checked
                          ? [...prev, column]
                          : prev.filter(item => item !== column)
                      )

                      setInputValues(prev => {
                        const updated = { ...prev }
                        if (!e.target.checked) delete updated[column]
                        return updated
                      })

                      setResult(null)
                    }}
                  />
                  <span>{column}</span>
                </label>
              ))}
            </div>

            {selectedFeatures.length > 0 && (
              <div style={{ marginTop: 25 }}>
                <h3>Enter Business Values</h3>
                <p className="page-subtitle">
                  Enter the values you want the model to use.
                </p>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 15,
                  marginTop: 15
                }}>
                  {selectedFeatures.map(column => (
                    <label key={column}>
                      <strong style={{
                        display: 'block',
                        marginBottom: 8
                      }}>
                        {column}
                      </strong>
                      <input
                        type={numericColumns.includes(column) ? 'number' : 'text'}
                        value={inputValues[column] ?? ''}
                        onChange={e => {
                          setInputValues(prev => ({
                            ...prev,
                            [column]: e.target.value
                          }))
                          setResult(null)
                        }}
                        placeholder={`Enter ${column}`}
                        style={{ width: '100%' }}
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'forecasting' && (
          <div style={{
            padding: 20,
            borderRadius: 12,
            background: '#111827',
            border: '1px solid #334155',
            marginBottom: 22
          }}>
            <h3>Forecast Configuration</h3>

            <label style={{ display: 'block', marginTop: 18 }}>
              Date Column
              <select
                value={dateColumn}
                onChange={e => {
                  setDateColumn(e.target.value)
                  setResult(null)
                }}
                style={{ width: '100%', marginTop: 8 }}
              >
                <option value="">Select date column</option>
                {uploadedColumns
  .filter(column => column !== targetColumn && isDateColumn(column))
  .map(column => (
    <option key={column} value={column}>
      {column}
    </option>
  ))}
              </select>
            </label>

            <label style={{ display: 'block', marginTop: 18 }}>
              Forecast Periods
              <select
                value={periods}
                onChange={e => setPeriods(Number(e.target.value))}
                style={{ width: '100%', marginTop: 8 }}
              >
                {[1, 2, 3, 4, 5, 6, 12].map(value => (
                  <option key={value} value={value}>
                    {value} periods
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <button
          className="primary-button"
          onClick={handlePrediction}
          disabled={loading || !uploadedData.length}
          style={{ width: '100%' }}
        >
          {loading ? 'Generating Prediction...' : 'Generate ML Prediction'}
        </button>

        {error && (
          <p style={{ color: '#ff6b6b', marginTop: 15 }}>{error}</p>
        )}
      </section>

      {result && (
        <section className="panel" style={{ marginTop: 20 }}>
          <h3>Prediction Results</h3>
          <p className="page-subtitle">{result.method}</p>
          <p>Target: {result.target}</p>

          
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
  <StatCard
    title="MAE"
    value={formatValue(result.metrics?.mae)}
    change={result.method === "Random Forest Regression" ? "Random Forest Regression" : "Linear Regression"}
    icon={Target}
  />

  <StatCard
    title="RMSE"
    value={formatValue(result.metrics?.rmse)}
    change={result.method === "Random Forest Regression" ? "Random Forest Regression" : "Linear Regression"}
    icon={TrendingDown}
  />

  <StatCard
    title="R² Score"
    value={formatValue(result.metrics?.r2_score)}
    change={result.method === "Random Forest Regression" ? "Random Forest Regression" : "Linear Regression"}
    icon={TrendingUp}
  />

  {result.metrics?.baseline && (
    <>
      <StatCard
        title="Baseline MAE"
        value={formatValue(result.metrics.baseline.mae)}
        change="Previous value benchmark"
        icon={Target}
      />

      <StatCard
        title="Baseline RMSE"
        value={formatValue(result.metrics.baseline.rmse)}
        change="Previous value benchmark"
        icon={TrendingDown}
      />

      <StatCard
        title="Baseline R² Score"
        value={formatValue(result.metrics.baseline.r2_score)}
        change="Previous value benchmark"
        icon={TrendingUp}
      />
     </>
  )} 
</div>
          {result.predicted_value !== null &&
            result.predicted_value !== undefined && (
              <div className="ai-feature" style={{ marginTop: 20 }}>
                <h3>Estimated Prediction</h3>
                <p>{result.target}</p>
                <h2>
                  {Number(result.predicted_value).toLocaleString('en-IN', {
                    maximumFractionDigits: 2
                  })}
                </h2>
                <p>Based on the business values you entered.</p>
              </div>
            )}

          {result.forecast && (
            <div style={{ marginTop: 20 }}>
              <h3>Future Forecast</h3>
              {result.forecast.map(item => (
                <div key={item.date} className="ai-feature">
                  {item.date}: {Number(item.predicted_value).toLocaleString('en-IN')}
                </div>
              ))}
            </div>
          )}

          <p className="page-subtitle" style={{ marginTop: 15 }}>
            {result.message}
          </p>
        </section>
      )}
    </div>
  )
}

// Reports Page

function ReportsPage({ uploadedData, uploadedColumns }) {
  const [selectedReport, setSelectedReport] = useState('');

  const reportCount = uploadedData.length ? 3 : 0;

  const findColumn = (pattern) =>
    uploadedColumns.find(col => pattern.test(col));

  const revenueCol = findColumn(/revenue|total.?amount|sales.?amount/i);
  const salesCol = findColumn(/quantity|units.?sold|sales.?count/i);
  const profitCol = findColumn(/profit/i);
  const productCol = findColumn(/product|category|item/i);
const quantityCol = salesCol;
const productPerformance = productCol
  ? Object.values(uploadedData.reduce((groups, row) => {
      const name = String(row[productCol] || 'Unknown');

      if (!groups[name]) {
        groups[name] = {
          name,
          revenue: 0,
          quantity: 0,
          records: 0
        };
      }

      const revenue = Number(
        String(row[revenueCol] ?? '').replace(/,/g, '')
      );

      const quantity = Number(
        String(row[quantityCol] ?? '').replace(/,/g, '')
      );

      groups[name].revenue += Number.isFinite(revenue) ? revenue : 0;
      groups[name].quantity += Number.isFinite(quantity) ? quantity : 0;
      groups[name].records += 1;

      return groups;
    }, {}))
  : [];

const getTotal = (column) => {
  if (!column) return null;

  return uploadedData.reduce((sum, row) => {
    const value = Number(
      String(row[column] ?? '').replace(/,/g, '')
    );

    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);
};

  const exportCSV = () => {
    if (!uploadedData.length) return;

    const headers = uploadedColumns;

    const escapeCSV = (value) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escapeCSV).join(','),
      ...uploadedData.map(row =>
        headers.map(col => escapeCSV(row[col])).join(',')
      )
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'DataMind_Business_Report.csv';
    link.click();

    URL.revokeObjectURL(url);
  };

  const reports = [
    ['Dataset Overview', 'Record count, columns and available fields'],
    ['Business Performance', 'Revenue, sales and profit metrics'],
    ['Product Performance', 'Product/category-level comparison']
  ];

  return (
    <>
      <PageTitle
        title="Reports & Exports"
        description="Review your uploaded business dataset and prepare reports."
      />

      <section className="stats-grid">
        <StatCard
          title="Dataset Records"
          value={formatValue(uploadedData.length)}
          change="Uploaded records"
          icon={FileBarChart}
          note="Current dataset"
        />
        <StatCard
          title="Dataset Columns"
          value={formatValue(uploadedColumns.length)}
          change="Available fields"
          icon={Boxes}
          note="Current dataset"
        />
        <StatCard
          title="Report Sections"
          value={formatValue(reportCount)}
          change={uploadedData.length ? 'Dataset available' : 'Upload required'}
          icon={FileSpreadsheet}
          note="Available report areas"
        />
        <StatCard
          title="Export Format"
          value="CSV"
          change="Download dataset"
          icon={Download}
          note="Available format"
        />
      </section>

      <section className="panel">
        <h3>Business Reports</h3>
        <p className="page-subtitle">
          Select a report section to view its details.
        </p>

        {reports.map(([name, desc]) => (
          <button
            key={name}
            onClick={() =>
              setSelectedReport(
                selectedReport === name ? '' : name
              )
            }
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 15,
              padding: '18px 4px',
              background: 'transparent',
              color: 'inherit',
              border: 'none',
              borderBottom: '1px solid #202b3b',
              cursor: 'pointer',
              textAlign: 'left'
            }}
          >
            <div>
              <strong style={{ fontSize: 13 }}>{name}</strong>
              <p className="stat-note" style={{ marginTop: 5 }}>
                {desc}
              </p>
            </div>
            <span style={{ color: '#38bdf8' }}>
              {selectedReport === name ? '−' : 'View →'}
            </span>
          </button>
        ))}

        {!uploadedData.length && (
          <p className="page-subtitle" style={{ marginTop: 15 }}>
            Upload a dataset to prepare business reports.
          </p>
        )}
      </section>

      {selectedReport && uploadedData.length > 0 && (
        <section className="panel" style={{ marginTop: 20 }}>
          <h3>{selectedReport}</h3>

          {selectedReport === 'Dataset Overview' && (
            <>
              <p className="page-subtitle">
                Uploaded dataset summary
              </p>
              <p>Total Records: <strong>{uploadedData.length}</strong></p>
              <p>Total Columns: <strong>{uploadedColumns.length}</strong></p>
              <h4 style={{ marginTop: 18 }}>Available Fields</h4>
              {uploadedColumns.map(col => (
                <p className="stat-note" key={col}>• {col}</p>
              ))}
            </>
          )}

          {selectedReport === 'Business Performance' && (
            <>
              <p className="page-subtitle">
                Business metrics calculated from uploaded data.
              </p>
              <p>
                Revenue: <strong>
                  {revenueCol ? formatValue(getTotal(revenueCol)) : 'Not available'}
                </strong>
              </p>
              <p>
                Sales / Quantity: <strong>
                  {salesCol ? formatValue(getTotal(salesCol)) : 'Not available'}
                </strong>
              </p>
              <p>
                Profit: <strong>
                  {profitCol ? formatValue(getTotal(profitCol)) : 'Not available'}
                </strong>
              </p>
              <p className="stat-note">
                Metrics are calculated only when matching columns exist.
              </p>
            </>
          )}

          
{selectedReport === 'Product Performance' && (
  <>
    <p className="page-subtitle">
      Product and category information from your dataset.
    </p>

    {productCol ? (
      <>
        <p>Product field: <strong>{productCol}</strong></p>

        <div style={{ overflowX: 'auto', marginTop: 16 }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            textAlign: 'left'
          }}>
            <thead>
              <tr>
                <th style={{ padding: 10 }}>Category</th>
                <th style={{ padding: 10 }}>Revenue</th>
                <th style={{ padding: 10 }}>Quantity</th>
                <th style={{ padding: 10 }}>Records</th>
              </tr>
            </thead>
            <tbody>
              {productPerformance.map(item => (
                <tr key={item.name}>
                  <td style={{ padding: 10 }}>{item.name}</td>
                  <td style={{ padding: 10 }}>
                    {revenueCol
                      ? item.revenue.toLocaleString('en-IN')
                      : 'Not available'}
                  </td>
                  <td style={{ padding: 10 }}>
                    {quantityCol
                      ? item.quantity.toLocaleString('en-IN')
                      : 'Not available'}
                  </td>
                  <td style={{ padding: 10 }}>{item.records}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ) : (
      <p className="stat-note">
        No product or category column found in this dataset.
      </p>
    )}
  </>
)}


          <button
            onClick={exportCSV}
            style={{
              marginTop: 20,
              padding: '11px 18px',
              borderRadius: 8,
              border: 'none',
              background: '#287bff',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Download size={16} />
            Export Dataset CSV
          </button>
        </section>
      )}

      {uploadedData.length > 0 && (
        <section style={{ marginTop: 20 }}>
          <button
            onClick={exportCSV}
            className="primary-button"
          >
            <Download size={17} />
            Download CSV Report
          </button>
        </section>
      )}
    </>
  );
}

// Settings Page
function SettingsPage() {
  return (
    <>
      <PageTitle
        title="Settings"
        description="Manage your DataMind AI workspace preferences."
      />
      <section className="panel">
        <h3>Workspace settings</h3>
        <p className="page-subtitle">
          Your current DataMind AI workspace configuration
        </p>

        {[
          ['Workspace name', 'DataMind AI Workspace'],
          ['Account type', 'Business analytics'],
          ['Application', 'DataMind AI'],
          ['Data source', 'Uploaded business dataset']
        ].map(([label, value]) => (
          <div
            key={label}
            style={{
              padding: '17px 5px',
              borderBottom: '1px solid #202b3b'
            }}
          >
            <p className="stat-note">{label}</p>
            <strong style={{ fontSize: 13 }}>{value}</strong>
          </div>
        ))}
      </section>
    </>
  )
}

// Main App
function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [uploadedData, setUploadedData] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('datamind_data')) || []
  } catch {
    return []
  }
})

const [uploadedColumns, setUploadedColumns] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('datamind_columns')) || []
  } catch {
    return []
  }
})
  const [aiAnalysis, setAiAnalysis] = useState(() => {
  return localStorage.getItem('datamind_aiAnalysis') || ''
})

const [correlations, setCorrelations] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('datamind_correlations')) || {}
  } catch {
    return {}
  }
})

const [productPerformance, setProductPerformance] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('datamind_productPerformance')) || null
  } catch {
    return null
  }
})
  useEffect(() => {
  try {
    localStorage.setItem('datamind_data', JSON.stringify(uploadedData))
    localStorage.setItem('datamind_columns', JSON.stringify(uploadedColumns))
    localStorage.setItem('datamind_aiAnalysis', aiAnalysis)
    localStorage.setItem('datamind_correlations', JSON.stringify(correlations))
    localStorage.setItem('datamind_productPerformance', JSON.stringify(productPerformance))
  } catch (error) {
    console.error('DataMind save error:', error)
  }
}, [uploadedData, uploadedColumns, aiAnalysis, correlations, productPerformance])

  const pageContent = {
    Overview: (
      <OverviewPage
        setActivePage={setActivePage}
        uploadedData={uploadedData}
        uploadedColumns={uploadedColumns}
      />
    ),

    'Data Upload': (
      <DataUpload
        data={uploadedData}
        setData={setUploadedData}
        columns={uploadedColumns}
        setColumns={setUploadedColumns}
        aiAnalysis={aiAnalysis}
        setAiAnalysis={setAiAnalysis}
        correlations={correlations}
        setCorrelations={setCorrelations}
        productPerformance={productPerformance}
        setProductPerformance={setProductPerformance}
      />
    ),

    Analytics: (
      <AnalyticsPage
        uploadedData={uploadedData}
        uploadedColumns={uploadedColumns}
      />
    ),

    Products: (
      <ProductsPage
        uploadedData={uploadedData}
        uploadedColumns={uploadedColumns}
      />
    ),

    'AI Predictions': (
      <PredictionsPage
        uploadedData={uploadedData}
        uploadedColumns={uploadedColumns}
      />
    ),

    Reports: (
      <ReportsPage
        uploadedData={uploadedData}
        uploadedColumns={uploadedColumns}
      />
    ),

    Settings: <SettingsPage />
  }
    if (!isLoggedIn) {
    return <LoginPage onLogin={() => setIsLoggedIn(true)} />
  }
  
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">
            <ChartNoAxesCombined size={23} />
          </div>
          <span>
            DataMind<span className="brand-blue"> AI</span>
          </span>
          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="workspace">
          <div className="workspace-avatar">D</div>
          <div>
            <strong>DataMind Workspace</strong>
            <small>Business analytics</small>
          </div>
          <ChevronDown size={16} className="muted-icon" />
        </div>

        <p className="nav-heading">WORKSPACE</p>
        <nav className="main-nav">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-link ${activePage === label ? 'active' : ''}`}
              onClick={() => {
                setActivePage(label)
                setMenuOpen(false)
              }}
            >
              <Icon size={19} />
              <span>{label}</span>
              {label === 'AI Predictions' && (
                <span className="new-tag">AI</span>
              )}
            </button>
          ))}
        </nav>

        <p className="nav-heading tools-heading">PREFERENCES</p>
        <button
          className={`nav-link ${activePage === 'Settings' ? 'active' : ''}`}
          onClick={() => {
            setActivePage('Settings')
            setMenuOpen(false)
          }}
        >
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon"><Sparkles size={18} /></div>
            <strong>Intelligence, unlocked.</strong>
            <p>Turn your business data into smarter decisions.</p>
            <button
              onClick={() => {
                setActivePage('AI Predictions')
                setMenuOpen(false)
              }}
            >
              Explore AI <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="profile">
            <div className="profile-avatar">AM</div>
            <div>
              <strong>Admin User</strong>
              <small>Administrator</small>
            </div>
            <MoreHorizontal size={20} className="muted-icon" />
          </div>
        </div>
      </aside>

      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu />
            </button>
            <div className="breadcrumb">
              Workspace <span>/</span> <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <button className="icon-button search-button">
              <Search size={19} />
            </button>
            <button className="icon-button notification-button">
              <Bell size={19} /><i />
            </button>
            <div className="topbar-divider" />
            <div className="top-profile">AM</div>
          </div>
        </header>

        <div className="page-container">
          {pageContent[activePage]}
          <footer className="footer">
            <span>© 2026 DataMind AI</span>
            <span>Intelligence for better decisions.</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
