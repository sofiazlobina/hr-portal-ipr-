import { useState, useEffect } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts'
import { reportsApi } from '../../api/reports'
import type { KPISummary, TopEmployee } from '../../api/reports'
import { useNotification } from '../../hooks/useNotification'
import styles from './Dashboard.module.css'

// Цвета для диаграммы
const COLORS = ['#2e86c1', '#f39c12', '#27ae60', '#e74c3c', '#95a5a6']

// Утилита для скачивания Blob
function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

export function Dashboard() {
  const showNotification = useNotification()
  const [kpi, setKpi] = useState<KPISummary | null>(null)
  const [topEmployees, setTopEmployees] = useState<TopEmployee[]>([])
  const [period, setPeriod] = useState('month')
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    loadDashboardData()
  }, [period])

  async function loadDashboardData() {
    try {
      setLoading(true)
      const [kpiData, topData] = await Promise.all([
        reportsApi.getKPI(period),
        reportsApi.getTopEmployees(5),
      ])
      setKpi(kpiData)
      setTopEmployees(topData)
    } catch (err) {
      showNotification('Ошибка загрузки дашборда', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleExportCSV() {
    try {
      setExporting(true)
      const blob = await reportsApi.exportDepartmentStatsCSV()
      downloadBlob(blob, 'department_stats.csv')
      showNotification('CSV файл скачан', 'success')
    } catch (err) {
      showNotification('Ошибка экспорта CSV', 'error')
    } finally {
      setExporting(false)
    }
  }

  async function handleExportExcel() {
    try {
      setExporting(true)
      const blob = await reportsApi.exportDepartmentStatsExcel()
      downloadBlob(blob, 'department_stats.xlsx')
      showNotification('Excel файл скачан', 'success')
    } catch (err) {
      showNotification('Ошибка экспорта Excel', 'error')
    } finally {
      setExporting(false)
    }
  }

  // Данные для круговой диаграммы
  const chartData = kpi
    ? [
        { name: 'Черновики', value: kpi.draft_plans },
        { name: 'Ожидает', value: kpi.pending_plans }, 
        { name: 'Утверждённые', value: kpi.approved_plans },
        { name: 'Отклонённые', value: kpi.rejected_plans },
        { name: 'Завершённые', value: kpi.completed_plans },
      ].filter((item) => item.value > 0)
    : []

  // Вычисляем total для расчёта процентов
  const total = chartData.reduce((sum, item) => sum + item.value, 0)

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка данных...</p>
      </div>
    )
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <h1>Дашборд</h1>
          <p>Общая статистика по индивидуальным планам развития</p>
        </div>
        <div className={styles.periodSelector}>
          <button
            className={period === 'week' ? styles.active : ''}
            onClick={() => setPeriod('week')}
          >
            Неделя
          </button>
          <button
            className={period === 'month' ? styles.active : ''}
            onClick={() => setPeriod('month')}
          >
            Месяц
          </button>
          <button
            className={period === 'year' ? styles.active : ''}
            onClick={() => setPeriod('year')}
          >
            Год
          </button>
        </div>
      </div>

      {/* KPI-карточки */}
      <section className={styles.kpiGrid} aria-label="Ключевые показатели">
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>📋</div>
          <div className={styles.kpiContent}>
            <div className={styles.kpiTitle}>Всего ИПР</div>
            <div className={styles.kpiValue}>{kpi?.total_plans || 0}</div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>⏳</div>
          <div className={styles.kpiContent}>
            <div className={styles.kpiTitle}>На согласовании</div>
            <div className={styles.kpiValue}>{kpi?.pending_plans || 0}</div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>📊</div>
          <div className={styles.kpiContent}>
            <div className={styles.kpiTitle}>Средний прогресс</div>
            <div className={styles.kpiValue}>{kpi?.avg_progress || 0}%</div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>👥</div>
          <div className={styles.kpiContent}>
            <div className={styles.kpiTitle}>Сотрудников</div>
            <div className={styles.kpiValue}>{kpi?.total_employees || 0}</div>
          </div>
        </div>
      </section>

      {/* График и таблица */}
      <div className={styles.chartsGrid}>
        {/* Круговая диаграмма */}
        <section className={styles.chartSection}>
          <h2>Распределение по статусам</h2>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }: { name: string; value: number }) => {
                    const percent = total > 0 ? (value / total) * 100 : 0
                    return `${name}: ${percent.toFixed(0)}%`
                  }}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className={styles.emptyState}>Нет данных для отображения</p>
          )}
        </section>

        {/* Топ сотрудников */}
        <section className={styles.topSection}>
          <h2>Топ-5 сотрудников по прогрессу</h2>
          {topEmployees.length > 0 ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Сотрудник</th>
                  <th>Отдел</th>
                  <th>ИПР</th>
                  <th>Прогресс</th>
                </tr>
              </thead>
              <tbody>
                {topEmployees.map((emp) => (
                  <tr key={emp.employee_id}>
                    <td>{emp.full_name}</td>
                    <td>{emp.department_name}</td>
                    <td>{emp.total_plans}</td>
                    <td>{emp.avg_progress}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={styles.emptyState}>Нет данных</p>
          )}
        </section>
      </div>

      {/* Кнопки экспорта */}
      <section className={styles.exportSection}>
        <h2>Экспорт отчётов</h2>
        <div className={styles.exportButtons}>
          <button
            className={styles.exportButton}
            onClick={handleExportCSV}
            disabled={exporting}
          >
            📄 Скачать CSV
          </button>
          <button
            className={`${styles.exportButton} ${styles.primary}`}
            onClick={handleExportExcel}
            disabled={exporting}
          >
            📊 Скачать Excel
          </button>
        </div>
      </section>
    </>
  )
}