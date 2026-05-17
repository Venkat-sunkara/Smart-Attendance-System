# Smart Attendance System Using Face Recognition 🚀

A modern, full-stack Smart Attendance System built with Python, Flask, and OpenCV. This application features real-time face detection and recognition, automatic attendance logging, and a beautifully designed glassmorphism dashboard.

## 🌟 Features

- **Real-Time Face Recognition**: Utilizes OpenCV's Haar cascades and `LBPHFaceRecognizer` to identify students instantly.
- **Auto-Attendance Logging**: Seamlessly logs attendance into daily auto-generated CSV files when a face is recognized.
- **Premium Admin Dashboard**: A responsive, dark-themed UI built with HTML/CSS/JS utilizing glassmorphism aesthetics.
- **Live Camera Feed Integration**: Uses the browser's webcam APIs (`getUserMedia`) to securely stream frames to the backend for processing.
- **Excel Report Export**: One-click download of the current day's attendance as a CSV file.

## 🛠️ Technology Stack

- **Backend**: Python, Flask
- **Computer Vision**: OpenCV (`opencv-contrib-python`)
- **Data Management**: Pandas (for CSV/Excel handling)
- **Frontend**: HTML5, Vanilla CSS, JavaScript

## 📂 Project Structure

```text
├── app.py                  # Main Flask application and API routes
├── recognizer.py           # OpenCV model training and prediction logic
├── requirements.txt        # Python dependencies
├── attendance/             # Auto-generated directory containing daily CSV logs
├── dataset/                # Auto-generated directory storing registered user images
├── static/                 
│   ├── css/style.css       # Premium Glassmorphism UI styling
│   └── js/main.js          # Frontend camera integration & API fetching
└── templates/
    └── index.html          # Main Dashboard and Registration view
```

## 🚀 Getting Started

### Prerequisites

Make sure you have Python 3.8+ installed.

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Venkat-sunkara/Smart-Attendance-System.git
   cd Smart-Attendance-System
   ```

2. **Install the required dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the Application:**
   ```bash
   python app.py
   ```

4. **Access the Dashboard:**
   Open your web browser and navigate to `http://127.0.0.1:5001` (or the port specified in your console).

## 💡 Usage Guide

1. **Register a Student:**
   - Go to the **Register Student** tab in the sidebar.
   - Enter the student's name.
   - Ensure you are looking at the camera and click **Capture Face**.
   - The system will capture 5 images and automatically train the recognition model.
2. **Mark Attendance:**
   - Navigate back to the **Dashboard**.
   - Click **Start Camera**, then click **Start Auto-Attendance**.
   - As registered faces appear in the camera feed, the system will recognize them and instantly log their attendance.
3. **Export Data:**
   - Click **Export Report** in the sidebar to download today's attendance logs in CSV format.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](../../issues).

## 📝 License

This project is licensed under the MIT License.
