import cv2
import os
import numpy as np
import json

# Ensure directories exist
os.makedirs('dataset', exist_ok=True)
os.makedirs('attendance', exist_ok=True)

face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
recognizer = cv2.face.LBPHFaceRecognizer_create()

LABEL_MAP_FILE = 'label_map.json'
MODEL_FILE = 'trainer.yml'

model_loaded = False

def get_label_map():
    if os.path.exists(LABEL_MAP_FILE):
        with open(LABEL_MAP_FILE, 'r') as f:
            return json.load(f)
    return {}

def save_label_map(label_map):
    with open(LABEL_MAP_FILE, 'w') as f:
        json.dump(label_map, f)

def load_model():
    global model_loaded
    if os.path.exists(MODEL_FILE):
        try:
            recognizer.read(MODEL_FILE)
            model_loaded = True
        except Exception as e:
            print(f"Error loading model: {e}")
            model_loaded = False
    else:
        model_loaded = False

# Try to load initially
load_model()

def train_model():
    global model_loaded
    dataset_path = 'dataset'
    faces = []
    labels = []
    label_map = get_label_map()
    current_label_id = len(label_map)
    
    # Reverse map to check if name already exists
    name_to_id = {v: int(k) for k, v in label_map.items()}

    print("Training model...")
    for root, dirs, files in os.walk(dataset_path):
        for file in files:
            if file.endswith("jpg") or file.endswith("png"):
                path = os.path.join(root, file)
                name = os.path.basename(root)
                
                if name not in name_to_id:
                    name_to_id[name] = current_label_id
                    label_map[str(current_label_id)] = name
                    current_label_id += 1
                
                label_id = name_to_id[name]
                
                image = cv2.imread(path)
                gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
                
                # Detect faces in the image to ensure we're training on faces only
                detected_faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5)
                
                # If face not found by cascade, just use the whole image (fallback)
                if len(detected_faces) == 0:
                    faces.append(cv2.resize(gray, (200, 200)))
                    labels.append(label_id)
                
                for (x, y, w, h) in detected_faces:
                    faces.append(cv2.resize(gray[y:y+h, x:x+w], (200, 200)))
                    labels.append(label_id)
                    
    if len(faces) > 0:
        recognizer.train(faces, np.array(labels))
        recognizer.save(MODEL_FILE)
        save_label_map(label_map)
        model_loaded = True
        print(f"Model trained on {len(faces)} faces.")
        return True
    
    print("No faces found to train.")
    return False

def predict_face(frame):
    if not model_loaded:
        return frame, []
        
    label_map = get_label_map()
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
    
    recognized_names = []
    
    for (x, y, w, h) in faces:
        roi_gray = cv2.resize(gray[y:y+h, x:x+w], (200, 200))
        label_id, confidence = recognizer.predict(roi_gray)
        
        # Lower confidence is better in LBPH (distance). Usually < 80 is considered a match
        if confidence < 80:
            name = label_map.get(str(label_id), "Unknown")
            recognized_names.append(name)
            color = (0, 255, 0) # Green for recognized
            text = f"{name}"
        else:
            name = "Unknown"
            color = (0, 0, 255) # Red for unknown
            text = "Unknown"
            
        cv2.rectangle(frame, (x, y), (x+w, y+h), color, 2)
        cv2.putText(frame, text, (x, y-10), cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)
        
    return frame, recognized_names
