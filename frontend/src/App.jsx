import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:8000/api";
const MAX_AMOUNT = 3000;

function toISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function todayISO() {
  return toISO(new Date());
}

function monthDays(year, month) {
  // month: 0-11
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const days = [];
  for (let d = 1; d <= last.getDate(); d++) {
    days.push(new Date(year, month, d));
  }
  const startWeekday = (first.getDay() + 6) % 7; // Пн=0 ... Вс=6
  return { days, startWeekday };
}

export default function App() {
  const [entries, setEntries] = useState([]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [weight, setWeight] = useState(70);
  const [weightInput, setWeightInput] = useState("70");
  const [goal, setGoal] = useState(2100);

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO());

  async function loadAll() {
    const [entriesRes, profileRes] = await Promise.all([
      fetch(`${API}/water`),
      fetch(`${API}/profile`),
    ]);
    setEntries(await entriesRes.json());
    const profile = await profileRes.json();
    setWeight(profile.weight);
    setGoal(profile.goal);
    setWeightInput(String(profile.weight));
  }

  useEffect(() => {
    loadAll();
  }, []);

  // Сумма по каждому дню
  const totalsByDate = {};
  for (const e of entries) {
    const d = e.date || todayISO();
    totalsByDate[d] = (totalsByDate[d] || 0) + e.amount_ml;
  }

  const dayEntries = entries.filter(
    (e) => (e.date || todayISO()) === selectedDate
  );
  const total = dayEntries.reduce((s, e) => s + e.amount_ml, 0);
  const percent = Math.min(100, Math.round((total / goal) * 100));
  const left = Math.max(0, goal - total);

  function handleAmountChange(e) {
    const raw = e.target.value;
    if (raw === "") {
      setAmount("");
      return;
    }
    const num = Number(raw);
    if (!Number.isNaN(num) && num >= 0 && num <= MAX_AMOUNT) {
      setAmount(raw);
    }
  }

  async function add(e) {
    e.preventDefault();
    const value = Number(amount);
    if (!amount || value <= 0 || value > MAX_AMOUNT) return;
    await fetch(`${API}/water`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount_ml: value,
        note,
        date: selectedDate,
      }),
    });
    setAmount("");
    setNote("");
    loadAll();
  }

  async function quickAdd(ml) {
    await fetch(`${API}/water`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount_ml: ml,
        note: "",
        date: selectedDate,
      }),
    });
    loadAll();
  }

  async function remove(id) {
    await fetch(`${API}/water/${id}`, { method: "DELETE" });
    loadAll();
  }

  async function saveProfile(e) {
    e.preventDefault();
    const w = Number(weightInput);
    if (!w || w <= 0 || w > 300) return;
    await fetch(`${API}/profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weight: w }),
    });
    loadAll();
  }

  async function resetProfile() {
    if (!window.confirm("Сбросить вес и норму к стандартным значениям?")) return;
    await fetch(`${API}/profile/reset`, { method: "POST" });
    loadAll();
  }

  async function resetAll() {
    if (!window.confirm("Очистить все записи и сбросить настройки?")) return;
    await fetch(`${API}/reset-all`, { method: "POST" });
    loadAll();
  }

  function changeMonth(delta) {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setViewMonth(m);
    setViewYear(y);
  }

  const { days, startWeekday } = monthDays(viewYear, viewMonth);
  const today = todayISO();
  const monthNames = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
  ];

  return (
    <div className="page">
      <div className="card">
        <div className="header">
          <h1>💧 Дневник воды</h1>
          <p className="subtitle">Следи за гидратацией каждый день</p>
        </div>

        <div className="profile">
          <form onSubmit={saveProfile} className="profile-form">
            <label>
              Вес (кг):
              <input
                type="number"
                min="1"
                max="300"
                step="1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
              />
            </label>
            <button type="submit">Сохранить</button>
            <button type="button" className="secondary" onClick={resetProfile}>
              Сбросить вес
            </button>
          </form>
          <p className="profile-hint">
            Норма: {goal} мл (30 мл × {weight} кг)
          </p>
        </div>

        <div className="calendar">
          <div className="calendar-head">
            <button onClick={() => changeMonth(-1)}>‹</button>
            <span>
              {monthNames[viewMonth]} {viewYear}
            </span>
            <button onClick={() => changeMonth(1)}>›</button>
          </div>
          <div className="calendar-weekdays">
            {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {Array.from({ length: startWeekday }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {days.map((d) => {
              const iso = toISO(d);
              const dayTotal = totalsByDate[iso] || 0;
              const done = dayTotal >= goal;
              const hasSome = dayTotal > 0;
              const isSelected = iso === selectedDate;
              const isToday = iso === today;
              return (
                <button
                  key={iso}
                  className={
                    "calendar-day" +
                    (isSelected ? " selected" : "") +
                    (isToday ? " today" : "") +
                    (done ? " done" : "") +
                    (hasSome && !done ? " partial" : "")
                  }
                  onClick={() => setSelectedDate(iso)}
                  title={`${iso}: ${dayTotal} мл`}
                >
                  <span className="day-number">{d.getDate()}</span>
                  {done && <span className="day-check">✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="stats">
          <div className="stat-main">
            <span className="stat-value">{total}</span>
            <span className="stat-unit">мл</span>
            <span className="stat-goal">из {goal} мл</span>
          </div>
          <div className="stat-extra">
            {left > 0 ? `Осталось ${left} мл` : "Цель достигнута! 🎉"}
          </div>
        </div>

        <div className="progress">
          <div className="progress-bar" style={{ width: `${percent}%` }} />
        </div>

        <div className="quick">
          <button onClick={() => quickAdd(100)}>+100 мл</button>
          <button onClick={() => quickAdd(250)}>+250 мл</button>
          <button onClick={() => quickAdd(500)}>+500 мл</button>
        </div>

        <form onSubmit={add} className="form">
          <input
            type="number"
            min="0"
            max={MAX_AMOUNT}
            step="10"
            placeholder="Объём, мл"
            value={amount}
            onChange={handleAmountChange}
            onKeyDown={(e) => {
              if (["e", "E", "+", "-"].includes(e.key)) e.preventDefault();
            }}
          />
          <input
            placeholder="Заметка (необязательно)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button type="submit">Добавить</button>
        </form>
        <p className="hint">
          Максимум за раз: {MAX_AMOUNT} мл
        </p>

        {dayEntries.length === 0 ? (
          <p className="empty">За этот день записей нет. Начни с первого стакана!</p>
        ) : (
          <ul className="list">
            {dayEntries.map((e) => (
              <li key={e.id}>
                <span className="entry-amount">{e.amount_ml} мл</span>
                {e.note && <span className="entry-note">{e.note}</span>}
                <button
                  className="remove"
                  onClick={() => remove(e.id)}
                  title="Удалить"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="footer-actions">
          <button className="danger" onClick={resetAll}>
            Очистить все данные
          </button>
        </div>
      </div>
    </div>
  );
}