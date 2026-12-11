SiswaOS: University Student Management Portal

Course: IMS566 Advanced Web Design Development and Content Management
Institution: Universiti Teknologi MARA (UiTM), Puncak Perdana Campus
Developer: Muhammad Iman Irfan Bin Faizu Rahman (@kemannz)

Live demo: https://kemannz.github.io/siswaos/
Repository: https://github.com/kemannz/siswaos

Project Title and Description

SiswaOS is a web application prototype for university students. It brings class timetables, deadlines, grades, spending and focus time into one place, and organises them by semester week. The design follows an "Editorial Academic" theme with a Dynamic Island navigation bar, light/dark mode, and two languages (Bahasa Melayu and English).

There is no database. All data is stored in the browser's localStorage, separately for each user. Login is simulated for the purpose of this project.

Features Included
Page	File	Purpose
Login / Register	index.html	Sign in, create an account, guest mode, demo account, error messages
Today (Dashboard)	dashboard.html	Semester Path, summary cards, money runway estimate, GPA and task charts
Classes	jadual.html	Class timetable grid, search, filter, sort, 3 styles, 16:9 / 9:16 ratios, download
Deadlines	tugasan.html	Task list grouped by semester week, status, categories, search, sort
Grades	cgpa.html	Subject table, current GPA, CGPA from previous semesters (per semester or cumulative), GPA trend chart, target calculator, search and filter
Wallet	bajet.html	Income and expense records, summary chart, PDF statement and receipts
Focus	fokus.html	Pomodoro timer that persists across pages, auto-saved notes, Spotify player

Extra features: Digital Matric Card, Admin Report and Security Check PDFs, study details form, and the UiTM 2026/2027 academic calendar (Group A and B), which fills in break and exam dates automatically. The PDF reports are in English.

Instructions to Test Login
Open index.html in Google Chrome (an internet connection is needed for the CDN libraries), or visit the live demo link above.
Click Fill Demo, or enter:
Email: student@uitm.edu.my
Password: siswa123
Click Sign In Now. The demo account is filled with sample (fictional) data so the charts and lists can be seen straight away.
Error test: enter a wrong password and an error message is shown.
Other options: register a new account, or choose Continue as Guest (empty workspace).

To restore the original sample data, clear the site data in Chrome and sign in again.

Frameworks and Libraries Used
HTML5, CSS3, JavaScript (ES6+)
Tailwind CSS 3.4.17 (Play CDN)
Chart.js 4.4.1 for bar, doughnut and line charts
jsPDF 2.5.1 for PDF generation
Phosphor Icons 2.1.1 for icons
Google Fonts: Fraunces and Inter
File Structure
File	Role
app.js	Core logic: accounts, data storage, PDFs, timer, Spotify
calendar.js	UiTM calendar and semester week calculation
grades.js	CGPA, previous semester results, trend chart and target
onboarding.js	Study details form
i18n.js	Bahasa Melayu translation
island.js	Dynamic Island navigation
demo.js	Sample data for the demo account
theme.js, theme.css	Colour theme, fonts and styles
login.html	Redirects to index.html
Calendar Note

UiTM dates were taken from the UiTM HEA academic calendar page (checked 5 December 2026). Dates may be amended or differ by campus, so please confirm with the official documents.
