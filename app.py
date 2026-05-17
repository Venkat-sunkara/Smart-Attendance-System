from flask import Flask, render_template, request, jsonify, send_file
import cv2
import numpy as np
import base64
import os
import pandas as pd
from datetime import datetime
from recognizer import train_model, predict_face, get_label_map

app = Flask(__name__)

ATTENDANCE_DIR = 'attendance'
os.makedirs(ATTENDANCE_DIR, exist_ok=True)

def get_today_file():
    date_str = datetime.now().strftime("%Y-%m-%d")
    return os.path.join(ATTENDANCE_DIR, f"attendance_{date_str}.csv")

def mark_attendance(name):
    file_path = get_today_file()
    now = datetime.now()
    time_str = now.strftime("%H:%M:%S")
    
    if os.path.exists(file_path):
        df = pd.read_csv(file_path)
    else:
        df = pd.DataFrame(columns=["Name", "Time", "Status"])
        
    if name not in df['Name'].values:
        new_row = pd.DataFrame([{"Name": name, "Time": time_str, "Status": "Present"}])
        df = pd.concat([df, new_row], ignore_index=True)
        df.to_csv(file_path, index=False)
        return True
    return False

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    name = data.get('name')
    images = data.get('images') # list of base64 images
    
    if not name or not images:
        return jsonify({"success": False, "message": "Name and images required."}), 400
        
    user_dir = os.path.join('dataset', name)
    os.makedirs(user_dir, exist_ok=True)
    
    for i, img_data in enumerate(images):
        # Handle data URL format if present
        if ',' in img_data:
            img_data = img_data.split(',')[1]
        nparr = np.frombuffer(base64.b64decode(img_data), np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        cv2.imwrite(os.path.join(user_dir, f"{i}.jpg"), img)
        
    # Train model
    success = train_model()
    if success:
        return jsonify({"success": True, "message": f"User {name} registered successfully."})
    else:
        return jsonify({"success": False, "message": "Failed to train model. Ensure faces are clearly visible."})

@app.route('/api/recognize', methods=['POST'])
def recognize():
    data = request.json
    image_data = data.get('image')
    
    if not image_data:
        return jsonify({"success": False}), 400
        
    # Decode base64 image
    if ',' in image_data:
        image_data = image_data.split(',')[1]
    
    try:
        nparr = np.frombuffer(base64.b64decode(image_data), np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        processed_frame, names = predict_face(frame)
        
        newly_marked = []
        for name in names:
            if name != "Unknown":
                if mark_attendance(name):
                    newly_marked.append(name)
                    
        # Encode processed frame back to base64 to show bounding boxes on frontend
        _, buffer = cv2.imencode('.jpg', processed_frame)
        b64_frame = "data:image/jpeg;base64," + base64.b64encode(buffer).decode('utf-8')
        
        return jsonify({
            "success": True,
            "names": names,
            "newly_marked": newly_marked,
            "frame": b64_frame
        })
    except Exception as e:
        print(f"Error processing frame: {e}")
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/stats', methods=['GET'])
def stats():
    file_path = get_today_file()
    total_present = 0
    recent_logs = []
    
    if os.path.exists(file_path):
        df = pd.read_csv(file_path)
        total_present = len(df)
        recent_logs = df.to_dict('records')
        
    # Get total registered users
    label_map = get_label_map()
    total_registered = len(label_map)
    
    return jsonify({
        "total_present": total_present,
        "total_registered": total_registered,
        "recent_logs": recent_logs[::-1][:10] # Last 10 records
    })

@app.route('/api/export', methods=['GET'])
def export():
    file_path = get_today_file()
    if os.path.exists(file_path):
        return send_file(file_path, as_attachment=True)
    return jsonify({"error": "No attendance data for today"}), 404

if __name__ == '__main__':
    app.run(debug=True, port=5001)
