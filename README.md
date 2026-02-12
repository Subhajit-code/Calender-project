# Calender-project
A responsive booking calendar built with React, JavaScript, and CSS that converts UK-based specialist availability into the user’s local timezone. It supports 24-hour booking restrictions, slot selection (1–15 slots), timezone handling (GMT/BST), and dynamic slot rendering with a clean and accessible UI.
🌍 Timezone-Based Booking Calendar

A responsive booking calendar built using **React, JavaScript, and CSS** that converts UK specialist availability into the user’s local timezone automatically.

This project was developed as a frontend internship task.



🚀 Features

 📅 Calendar Grid
- Displays 7 days starting from tomorrow
- Each column shows:
  - Day name (Sat, Sun, etc.)
  - Date number
  - Available time slots
- Shows **"No Slots"** if no availability exists
- Responsive design



 🌎 Timezone Conversion
- UK availability (GMT/BST) is converted to the user’s local timezone
- Uses `Intl.DateTimeFormat` for accurate timezone handling
- Handles day rollover (e.g., UK Monday evening → Tuesday in India)

Example:
Mon 18:30 UK → Tue 00:00 IST




⏳ Booking Rules
- Slots within **24 hours** from current local time are disabled
- Users can select:
  - Minimum: 1 slot
  - Maximum: 15 slots
- Selected slots are highlighted
- On clicking **"Book Now"**, selected slots are logged:


🎨 UI Features
Slot buttons with active/disabled states

Already booked slots shown in gray

12-hour time format (AM/PM)

"Book Now" button with selected slots preview

Accessible with ARIA attributes

Keyboard navigation support

➕ Bonus Features
Handles both GMT and BST

Horizontal scroll for additional weeks (up to 8 weeks)

Accessibility-focused structure

🛠 Tech Stack
React (Vite)

JavaScript (ES6+)

CSS






Intl.DateTimeFormat for timezone conversion

