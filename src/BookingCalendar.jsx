"use client";
import { useState, useEffect } from "react";

const animationStyles = ` 
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0);    }
  }
  @keyframes slideInRight {
    from { opacity: 0; transform: translateX(30px); }
    to   { opacity: 1; transform: translateX(0);    }
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.78; }
  }
  @keyframes shimmer {
    0%   { transform: translateX(-120%); }
    100% { transform: translateX(120%);  }
  }
  @keyframes cardEnter {
    from { opacity: 0; transform: scale(0.92) translateY(18px); }
    to   { opacity: 1; transform: scale(1)    translateY(0);    }
  }
  @keyframes slotSelect {
    0%   { transform: scale(0.92); }
    60%  { transform: scale(1.06); }
    100% { transform: scale(1);    }
  }
  @keyframes slotDeselect {
    0%   { transform: scale(1.04); }
    100% { transform: scale(1);    }
  }
  @keyframes slideDownFade {
    from { opacity: 0; transform: translateY(-20px); }
    to   { opacity: 1; transform: translateY(0);     }
  }
  .calendar-column {
    animation: cardEnter 0.7s cubic-bezier(0.34, 1.16, 0.64, 1) both;
  }
  .calendar-column:nth-child(1) { animation-delay: 80ms; }
  .calendar-column:nth-child(2) { animation-delay: 140ms; }
  .calendar-column:nth-child(3) { animation-delay: 200ms; }
  .calendar-column:nth-child(4) { animation-delay: 260ms; }
  .calendar-column:nth-child(5) { animation-delay: 320ms; }
  .calendar-column:nth-child(6) { animation-delay: 380ms; }
  .calendar-column:nth-child(7) { animation-delay: 440ms; }
  .selected-item     { animation: fadeInUp 0.5s ease-out both; }
  .no-slots          { animation: pulse 2.5s infinite ease-in-out; }
  .slot-button.selected { animation: slotSelect 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
  .slot-button:not(.selected):active { animation: slotDeselect 0.18s ease-out; }
`;

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Recurring weekly availability (applies to all weeks)
const WEEKLY_AVAILABILITY = {
  Sat: { slots: ["10:00", "10:30", "11:00"] },
  Sun: { slots: ["14:00", "14:30", "15:00"] },
  Mon: { slots: ["18:00", "18:30", "19:00"] },
  Tue: { slots: [] },
  Wed: { slots: [] },
  Thu: { slots: [] },
  Fri: { slots: [] },
};

// Specific date availability (overrides weekly for that specific date)
// Format: "DD-MM-YYYY": { slots: ["HH:MM", ...] }
const SPECIFIC_DATE_AVAILABILITY = {};

const DUMMY_BOOKINGS = {
  "27-09-2025": { "10:00": "booked" },
  "29-09-2025": { "14:00": "booked", "14:30": "booked" },
};

const STORAGE_KEY = "bookingCalendar_bookings";
const SLOTS_STORAGE_KEY = "bookingCalendar_createdSlots";

export default function BookingCalendar() {
  const [bookings, setBookings] = useState(() => {
    if (typeof window === "undefined") return DUMMY_BOOKINGS;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved
        ? { ...DUMMY_BOOKINGS, ...JSON.parse(saved) }
        : DUMMY_BOOKINGS;
    } catch {
      return DUMMY_BOOKINGS;
    }
  });

  // Load created slots from localStorage
  const [createdSlots, setCreatedSlots] = useState(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem(SLOTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Merge into SPECIFIC_DATE_AVAILABILITY
        Object.keys(parsed).forEach((dateKey) => {
          SPECIFIC_DATE_AVAILABILITY[dateKey] = parsed[dateKey];
        });
        return parsed;
      }
      return {};
    } catch {
      return {};
    }
  });

  
  // NEW: Admin-like slot creation 
  const [newDate, setNewDate] = useState("");
  const [newUkTime, setNewUkTime] = useState("");
  const [createMsg, setCreateMsg] = useState(null);

  const addNewSlot = () => {
    if (!newDate || !newUkTime) {
      setCreateMsg({ type: "error", text: "Please fill date and UK time" });
      return;
    }

    const dateObj = new Date(newDate);
    if (isNaN(dateObj.getTime())) {
      setCreateMsg({ type: "error", text: "Invalid date format" });
      return;
    }

    // Validate date is not before calendar start
    const selectedDate = new Date(
      dateObj.getFullYear(),
      dateObj.getMonth(),
      dateObj.getDate(),
    );
    const calendarStart = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate(),
    );

    if (selectedDate < calendarStart) {
      setCreateMsg({
        type: "error",
        text: `Date cannot be before ${getFormattedDate(startDate)}`,
      });
      return;
    }

    if (!/^\d{2}:\d{2}$/.test(newUkTime)) {
      setCreateMsg({ type: "error", text: "Time must be HH:MM (24-hour)" });
      return;
    }

    // Format date as DD-MM-YYYY for specific date storage
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();
    const dateKey = `${day}-${month}-${year}`;
    const dayName = DAY_NAMES[dateObj.getDay()];

    // Check if this slot already exists in custom slots
    const existingCustomSlots = createdSlots[dateKey]?.slots || [];
    if (existingCustomSlots.includes(newUkTime)) {
      setCreateMsg({
        type: "error",
        text: `Slot ${newUkTime} already exists for ${dateKey}! (Custom slot)`,
      });
      return;
    }

    // Check if this slot already exists in weekly recurring slots
    const weeklySlots = WEEKLY_AVAILABILITY[dayName]?.slots || [];
    if (weeklySlots.includes(newUkTime)) {
      setCreateMsg({
        type: "error",
        text: `Slot ${newUkTime} already exists on all ${dayName}s! (Weekly recurring slot)`,
      });
      return;
    }

    // Add to SPECIFIC_DATE_AVAILABILITY (for immediate display)
    if (!SPECIFIC_DATE_AVAILABILITY[dateKey]) {
      SPECIFIC_DATE_AVAILABILITY[dateKey] = { slots: [] };
    }
    if (!SPECIFIC_DATE_AVAILABILITY[dateKey].slots.includes(newUkTime)) {
      SPECIFIC_DATE_AVAILABILITY[dateKey].slots.push(newUkTime);
      SPECIFIC_DATE_AVAILABILITY[dateKey].slots.sort();
    }

    // Update state (triggers localStorage save)
    setCreatedSlots((prev) => {
      const updated = { ...prev };
      if (!updated[dateKey]) {
        updated[dateKey] = { slots: [] };
      }
      if (!updated[dateKey].slots.includes(newUkTime)) {
        updated[dateKey].slots.push(newUkTime);
        updated[dateKey].slots.sort();
      }
      return updated;
    });

    setCreateMsg({
      type: "success",
      text: `✓ Added ${newUkTime} UK on ${dayName} ${dateKey}`,
    });
    setNewDate("");
    setNewUkTime("");
  };
  

  const [notification, setNotification] = useState(null);

  useEffect(() => {
    const styleTag = document.createElement("style");
    styleTag.textContent = animationStyles;
    styleTag.setAttribute("data-booking-animations", "true");
    document.head.appendChild(styleTag);
    return () => {
      const existingTag = document.querySelector(
        "style[data-booking-animations]",
      );
      if (existingTag) existingTag.remove();
    };
  }, []);

  useEffect(() => {
    try {
      const toSave = { ...bookings };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (err) {
      console.warn("Could not save bookings to localStorage", err);
    }
  }, [bookings]);

  // Save created slots to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(createdSlots));
    } catch (err) {
      console.warn("Could not save created slots to localStorage", err);
    }
  }, [createdSlots]);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const userTz =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const [startDate, setStartDate] = useState(tomorrow);
  const [selected, setSelected] = useState(new Set());

  const maxDate = new Date(tomorrow);
  maxDate.setDate(maxDate.getDate() + 7 * 8 - 1);

  const prevWeek = () => {
    const candidate = new Date(startDate);
    candidate.setDate(candidate.getDate() - 7);
    if (candidate >= tomorrow) setStartDate(candidate);
  };

  const nextWeek = () => {
    const candidate = new Date(startDate);
    candidate.setDate(candidate.getDate() + 7);
    if (candidate <= maxDate) setStartDate(candidate);
  };

  const getDateString = (date) => {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  // Helper to format date for HTML date input (YYYY-MM-DD)
  const formatDateForInput = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getFormattedDate = (date) =>
    date.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const getDayName = (date) =>
    date.toLocaleDateString("en-US", { weekday: "short" });

  // FIXED: Proper UK to IST conversion
  // The resulting Date object's UTC time represents the IST wall clock time
  const convertUKToIST = (ukTimeStr, ukDate) => {
    const [hours, minutes] = ukTimeStr.split(":").map(Number);

    const year = ukDate.getFullYear();
    const month = ukDate.getMonth();
    const day = ukDate.getDate();

    // Create UTC timestamp for UK time
    const ukAsUTC = Date.UTC(year, month, day, hours, minutes, 0, 0);

    // Add 5.5 hours to get IST
    const istMillis = ukAsUTC + 5.5 * 60 * 60 * 1000;

    return new Date(istMillis);
  };

  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(startDate);
    day.setDate(day.getDate() + i);
    return day;
  });

  const slotsByDate = {};

  days.forEach((localDay) => {
    const dayOfWeek = DAY_NAMES[localDay.getDay()];
    const ukDateStr = getDateString(localDay);

    // Get slots from both weekly recurring and specific date availability
    const weeklySlots = WEEKLY_AVAILABILITY[dayOfWeek]?.slots || [];
    const specificSlots = SPECIFIC_DATE_AVAILABILITY[ukDateStr]?.slots || [];

    // Combine and deduplicate slots
    const availableSlots = [
      ...new Set([...weeklySlots, ...specificSlots]),
    ].sort();

    availableSlots.forEach((ukTime) => {
      const istDateTime = convertUKToIST(ukTime, localDay);
      // Use UTC methods to extract IST date components since we stored IST as UTC
      const localKey = `${String(istDateTime.getUTCDate()).padStart(2, "0")}-${String(istDateTime.getUTCMonth() + 1).padStart(2, "0")}-${istDateTime.getUTCFullYear()}`;

      if (!slotsByDate[localKey]) slotsByDate[localKey] = [];

      // Check if this is a custom-created slot
      const isCustomSlot =
        specificSlots.includes(ukTime) && !weeklySlots.includes(ukTime);

      const display12 = istDateTime.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "UTC",
      });

      const display24 = istDateTime.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "UTC",
      });

      const dateStr = getDateString(localDay); // UK day for booking key
      const isBooked =
        bookings[dateStr]?.[ukTime] === "booked" ||
        DUMMY_BOOKINGS[dateStr]?.[ukTime] === "booked";

      const hoursDiff =
        (istDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);
      const tooSoon = hoursDiff < 24;

      slotsByDate[localKey].push({
        localIso: istDateTime.toISOString(),
        display12,
        display24,
        ukTime,
        isBooked,
        tooSoon,
        isCustomSlot, // Flag for user-created slots
        dateObj: new Date(istDateTime),
        localDate: istDateTime,
        ukDate: localDay, // Store the UK date for booking reference
      });
    });
  });

  Object.values(slotsByDate).forEach((arr) =>
    arr.sort((a, b) => a.localIso.localeCompare(b.localIso)),
  );

  const toggle = (slot) => {
    if (slot.tooSoon || slot.isBooked) return;
    const key = slot.localIso;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        if (next.size >= 15) return prev;
        next.add(key);
      }
      return next;
    });
  };

  const bookNow = () => {
    if (selected.size < 1 || selected.size > 15) {
      setNotification({
        type: "error",
        message: "Please select between 1 and 15 slots.",
      });
      return;
    }

    const payload = Array.from(selected)
      .map((iso) => {
        const slot = Object.values(slotsByDate)
          .flat()
          .find((s) => s.localIso === iso);
        if (!slot) return null;
        const dateStr = getDateString(slot.ukDate); // Use UK date for booking
        return { dateStr, ukTime: slot.ukTime, displayTime: slot.display12 };
      })
      .filter(Boolean);

    setBookings((prev) => {
      const updated = { ...prev };
      payload.forEach(({ dateStr, ukTime }) => {
        if (!updated[dateStr]) updated[dateStr] = {};
        updated[dateStr][ukTime] = "booked";
      });
      return updated;
    });

    const timeStr = payload.map((p) => p.displayTime).join(", ");
    const dateStrs = [...new Set(payload.map((p) => p.dateStr))].join(" & ");
    setNotification({
      type: "success",
      message: `Booking confirmed! ${payload.length} slot${payload.length === 1 ? "" : "s"} on ${dateStrs} at ${timeStr}`,
    });
    setSelected(new Set());
  };

  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);

  return (
    <div
      style={{
        maxWidth: "1240px",
        margin: "0 auto",
        padding: "3rem 1.5rem",
        background: "linear-gradient(145deg, #f8f9ff 0%, #eef2ff 100%)",
        minHeight: "100vh",
        fontFamily: '"Inter", system-ui, sans-serif',
        color: "#1e293b",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {notification && (
        <div
          style={{
            marginBottom: "1.8rem",
            padding: "1rem 1.5rem",
            borderRadius: "16px",
            background: notification.type === "success" ? "#10b981" : "#ef4444",
            color: "white",
            fontWeight: "600",
            fontSize: "1.1rem",
            textAlign: "center",
            boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
            animation: "slideDownFade 0.4s ease-out both",
          }}
        >
          {notification.message}
        </div>
      )}

      <h1
        style={{
          fontSize: "3rem",
          fontWeight: "800",
          color: "#0f172a",
          marginBottom: "0.5rem",
          textAlign: "center",
          letterSpacing: "-0.8px",
          fontFamily: '"Playfair Display", serif',
        }}
      >
        Schedule Your Session
      </h1>

      <p
        style={{
          textAlign: "center",
          color: "#64748b",
          fontSize: "1.1rem",
          marginBottom: "2.5rem",
        }}
      >
        Your Timezone: <strong>{userTz}</strong>
      </p>

      {/* Add new slot section */}
      <div
        style={{
          background: "white",
          borderRadius: "16px",
          padding: "1.8rem",
          marginBottom: "2.5rem",
          boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
          border: "1px solid #e2e8f0",
        }}
      >
        <h3 style={{ margin: "0 0 1.2rem 0", color: "#1e293b" }}>
          Add New Availability Slot (UK time)
        </h3>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1rem",
            alignItems: "center",
          }}
        >
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            min={formatDateForInput(startDate)}
            style={{
              padding: "0.8rem 1rem",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "1rem",
              minWidth: "180px",
            }}
          />
          <input
            type="text"
            placeholder="UK time (HH:MM)"
            value={newUkTime}
            onChange={(e) => setNewUkTime(e.target.value)}
            style={{
              padding: "0.8rem 1rem",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "1rem",
              width: "140px",
            }}
          />
          <button
            onClick={addNewSlot}
            style={{
              padding: "0.8rem 1.6rem",
              background: "#4f46e5",
              color: "white",
              border: "none",
              borderRadius: "10px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            Add Slot
          </button>
        </div>
        {createMsg && (
          <div
            style={{
              marginTop: "1rem",
              padding: "0.8rem 1.2rem",
              borderRadius: "10px",
              background: createMsg.type === "success" ? "#d1fae5" : "#fee2e2",
              color: createMsg.type === "success" ? "#065f46" : "#991b1b",
            }}
          >
            {createMsg.text}
          </div>
        )}
        <p style={{ marginTop: "1rem", fontSize: "0.9rem", color: "#64748b" }}>
          Note: You can add slots for any date from{" "}
          {getFormattedDate(startDate)} onwards. Past dates are blocked.
          Navigate weeks to see how your added slots appear.
          {Object.keys(createdSlots).length > 0 && (
            <span
              style={{
                display: "block",
                marginTop: "0.5rem",
                color: "#10b981",
                fontWeight: "600",
              }}
            >
              ✓{" "}
              {Object.values(createdSlots).reduce(
                (acc, dateSlots) => acc + dateSlots.slots.length,
                0,
              )}{" "}
              custom slot(s) created
            </span>
          )}
        </p>
      </div>

      {/* Week navigation */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "2.5rem",
          gap: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={prevWeek}
          disabled={startDate <= tomorrow}
          style={{
            padding: "0.9rem 2rem",
            borderRadius: "14px",
            border: "none",
            background: startDate <= tomorrow ? "#e2e8f0" : "#6366f1",
            color: "white",
            cursor: startDate <= tomorrow ? "not-allowed" : "pointer",
            fontWeight: "700",
            fontSize: "1rem",
            transition: "all 0.3s ease",
            boxShadow:
              startDate <= tomorrow
                ? "none"
                : "0 6px 20px rgba(99,102,241,0.3)",
          }}
        >
          ← Previous Week
        </button>
        <span
          style={{
            fontWeight: "800",
            color: "#1e293b",
            fontSize: "1.4rem",
            letterSpacing: "-0.3px",
          }}
        >
          {getFormattedDate(startDate)} – {getFormattedDate(endDate)}
        </span>
        <button
          onClick={nextWeek}
          disabled={new Date(startDate.getTime() + 7 * 86400000) > maxDate}
          style={{
            padding: "0.9rem 2rem",
            borderRadius: "14px",
            border: "none",
            background:
              new Date(startDate.getTime() + 7 * 86400000) > maxDate
                ? "#e2e8f0"
                : "#6366f1",
            color: "white",
            cursor:
              new Date(startDate.getTime() + 7 * 86400000) > maxDate
                ? "not-allowed"
                : "pointer",
            fontWeight: "700",
            fontSize: "1rem",
            transition: "all 0.3s ease",
            boxShadow:
              new Date(startDate.getTime() + 7 * 86400000) > maxDate
                ? "none"
                : "0 6px 20px rgba(99,102,241,0.3)",
          }}
        >
          Next Week →
        </button>
      </div>

      {/* Calendar grid */}
      <div style={{ overflowX: "auto", paddingBottom: "1.5rem" }}>
        <div
          style={{
            display: "flex",
            gap: "1.6rem",
            minWidth: "min-content",
          }}
        >
          {days.map((day, idx) => {
            const dateKey = getDateString(day);
            const slots = slotsByDate[dateKey] || [];
            return (
              <div
                key={idx}
                className="calendar-column"
                style={{
                  width: "280px",
                  flexShrink: 0,
                  background: "white",
                  borderRadius: "24px",
                  boxShadow: "0 12px 36px rgba(0,0,0,0.09)",
                  overflow: "hidden",
                  transition: "all 0.4s cubic-bezier(0.34, 1.16, 0.64, 1)",
                }}
              >
                <div
                  style={{
                    background:
                      "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
                    color: "white",
                    padding: "1.6rem 1.2rem",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "1rem",
                      fontWeight: "700",
                      letterSpacing: "1.4px",
                      textTransform: "uppercase",
                      opacity: 0.92,
                    }}
                  >
                    {getDayName(day)}
                  </div>
                  <div
                    style={{
                      fontSize: "3.2rem",
                      fontWeight: "900",
                      marginTop: "0.2rem",
                      lineHeight: 0.9,
                      fontFamily: '"Playfair Display", serif',
                    }}
                  >
                    {day.getDate()}
                  </div>
                </div>
                <div
                  style={{
                    padding: "1.4rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.9rem",
                    minHeight: "320px",
                  }}
                >
                  {slots.length === 0 ? (
                    <div
                      className="no-slots"
                      style={{
                        color: "#94a3b8",
                        fontSize: "1.1rem",
                        fontWeight: "500",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        height: "100%",
                        textAlign: "center",
                      }}
                    >
                      No availability this day
                    </div>
                  ) : (
                    slots.map((slot) => {
                      const isSelected = selected.has(slot.localIso);
                      const disabled = slot.tooSoon || slot.isBooked;
                      let btnStyle = {
                        padding: "1rem",
                        borderRadius: "14px",
                        border: "none",
                        fontWeight: "600",
                        fontSize: "1.02rem",
                        transition: "all 0.28s ease",
                        cursor: disabled ? "not-allowed" : "pointer",
                        background: disabled ? "#f1f5f9" : "#fafcff",
                        color: disabled ? "#94a3b8" : "#1e293b",
                        boxShadow: "0 3px 10px rgba(0,0,0,0.05)",
                      };
                      if (disabled) {
                        btnStyle = { ...btnStyle, opacity: 0.6 };
                      } else if (isSelected) {
                        btnStyle = {
                          ...btnStyle,
                          background:
                            "linear-gradient(135deg, #6366f1, #4f46e5)",
                          color: "white",
                          boxShadow: "0 10px 28px rgba(99,102,241,0.4)",
                          transform: "translateY(-3px)",
                        };
                      }
                      return (
                        <button
                          key={slot.localIso}
                          onClick={() => toggle(slot)}
                          disabled={disabled}
                          className={`slot-button ${isSelected ? "selected" : ""}`}
                          style={btnStyle}
                          title={
                            slot.isBooked
                              ? "Already booked"
                              : slot.tooSoon
                                ? "Too soon (within 24h)"
                                : "Select slot"
                          }
                        >
                          <div style={{ fontSize: "1.1rem" }}>
                            {slot.display12}
                            {slot.isCustomSlot && (
                              <span
                                style={{
                                  marginLeft: "0.5rem",
                                  fontSize: "0.7rem",
                                  background: "#10b981",
                                  color: "white",
                                  padding: "0.15rem 0.4rem",
                                  borderRadius: "4px",
                                  fontWeight: "700",
                                  verticalAlign: "middle",
                                }}
                              >
                                NEW
                              </span>
                            )}
                          </div>
                          <div
                            style={{
                              fontSize: "0.82rem",
                              opacity: 0.9,
                              marginTop: "0.3rem",
                            }}
                          >
                            ({slot.ukTime} UK)
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected slots panel */}
      <div
        style={{
          marginTop: "3rem",
          padding: "2.2rem",
          background: "white",
          borderRadius: "24px",
          boxShadow: "0 16px 48px rgba(0,0,0,0.1)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1.5rem",
            marginBottom: "1.8rem",
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: "1.6rem",
              fontWeight: "800",
              color: "#0f172a",
            }}
          >
            Selected Slots:{" "}
            <span style={{ color: "#6366f1" }}>{selected.size}</span>
            <span
              style={{
                fontSize: "0.95rem",
                color: "#64748b",
                marginLeft: "0.8rem",
              }}
            >
              (max 15)
            </span>
          </h3>
          <button
            onClick={bookNow}
            disabled={selected.size === 0}
            style={{
              padding: "1.2rem 3.2rem",
              borderRadius: "16px",
              border: "none",
              background: selected.size === 0 ? "#e2e8f0" : "#6366f1",
              color: "white",
              fontWeight: "800",
              fontSize: "1.15rem",
              cursor: selected.size === 0 ? "not-allowed" : "pointer",
              transition: "all 0.38s ease",
              boxShadow:
                selected.size > 0
                  ? "0 12px 36px rgba(99,102,241,0.45)"
                  : "none",
            }}
          >
            Confirm Booking
          </button>
        </div>

        {selected.size > 0 && (
          <div
            style={{
              background: "#f8f9ff",
              borderRadius: "16px",
              padding: "1.8rem",
              borderLeft: "6px solid #6366f1",
            }}
          >
            <h4
              style={{
                margin: "0 0 1.4rem 0",
                color: "#1e293b",
                fontSize: "1.25rem",
                fontWeight: "700",
              }}
            >
              Your Selections
            </h4>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
            >
              {Array.from(selected)
                .map((iso) => {
                  const slot = Object.values(slotsByDate)
                    .flat()
                    .find((s) => s.localIso === iso);
                  return slot ? (
                    <div
                      key={iso}
                      className="selected-item"
                      style={{
                        padding: "1.1rem 1.5rem",
                        background: "white",
                        borderRadius: "14px",
                        border: "1px solid #e2e8f0",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: "1.05rem",
                        color: "#334155",
                        boxShadow: "0 3px 12px rgba(0,0,0,0.05)",
                        transition: "all 0.28s ease",
                      }}
                    >
                      <span>
                        <strong>{slot.display12}</strong>{" "}
                        <span style={{ color: "#64748b" }}>
                          ({slot.ukTime} UK)
                        </span>
                      </span>
                    </div>
                  ) : null;
                })
                .sort()}
            </div>
          </div>
        )}
      </div>

      {/* Disclaimer Footer */}
      <footer
        style={{
          marginTop: "auto",
          padding: "2.5rem 1rem 1.5rem",
          textAlign: "center",
          color: "#64748b",
          fontSize: "0.95rem",
          lineHeight: 1.6,
          borderTop: "1px solid #e2e8f0",
          marginTop: "4rem",
        }}
      >
        <p>
          <strong>Important notice:</strong> This is a demonstration booking
          system. All selected and confirmed slots are stored only in your
          browser's <strong>local storage</strong>. When you book a slot, it
          becomes unavailable for other users{" "}
          <em>on this same device/browser</em>. Bookings are not saved on any
          server and will be lost if you clear your browser data or use a
          different device/browser.
        </p>
        <p style={{ marginTop: "0.8rem", fontSize: "0.9rem" }}>
          In a real application, bookings would be managed on a server to
          prevent double bookings across users.
        </p>
      </footer>
    </div>
  );
}
