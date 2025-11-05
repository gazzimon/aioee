#!/usr/bin/env python3
"""
Script de análisis de video para detección de ciclos en operaciones industriales
Utiliza MediaPipe para pose estimation y algoritmos personalizados para detección de patrones
"""

import cv2
import mediapipe as mp
import numpy as np
import json
import sys
import os
from datetime import datetime
import logging
from typing import List, Tuple, Dict
import math
from scipy.signal import find_peaks
from sklearn.cluster import KMeans
import argparse

# Configurar logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class IndustrialVideoAnalyzer:
    """
    Analizador de videos industriales para detección de ciclos repetitivos
    usando pose estimation y análisis de patrones
    """
    
    def __init__(self):
        # Inicializar MediaPipe Pose
        self.mp_pose = mp.solutions.pose
        self.pose = self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            enable_segmentation=False,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        
        # Puntos clave del cuerpo (landmarks) de MediaPipe
        self.body_landmarks = {
            'nose': 0, 'left_eye_inner': 1, 'left_eye': 2, 'left_eye_outer': 3,
            'right_eye_inner': 4, 'right_eye': 5, 'right_eye_outer': 6,
            'left_ear': 7, 'right_ear': 8,
            'mouth_left': 9, 'mouth_right': 10,
            'left_shoulder': 11, 'right_shoulder': 12,
            'left_elbow': 13, 'right_elbow': 14,
            'left_wrist': 15, 'right_wrist': 16,
            'left_pinky': 17, 'right_pinky': 18,
            'left_index': 19, 'right_index': 20,
            'left_thumb': 21, 'right_thumb': 22,
            'left_hip': 23, 'right_hip': 24,
            'left_knee': 25, 'right_knee': 26,
            'left_ankle': 27, 'right_ankle': 28,
            'left_heel': 29, 'right_heel': 30,
            'left_foot_index': 31, 'right_foot_index': 32
        }
        
        # Puntos clave del torso (sin manos para evitar ruido)
        self.torso_landmarks = [
            11, 12, 23, 24,  # Hombros y caderas
            13, 14, 25, 26   # Codos y rodillas
        ]
        
        # Inicializar detectores de movimientos
        self.motion_detector = MotionDetector()
        self.cycle_detector = CycleDetector()
        
    def analyze_video(self, video_path: str, config: Dict) -> Dict:
        """
        Analiza un video completo para detectar ciclos repetitivos
        """
        logger.info(f"Iniciando análisis de video: {video_path}")
        logger.info(f"Configuración: {json.dumps(config, indent=2)}")
        
        # Obtener información del video
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError(f"No se pudo abrir el video: {video_path}")
            
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = frame_count / fps
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        logger.info(f"Video info: {fps} FPS, {frame_count} frames, {duration:.2f}s, {width}x{height}")
        
        # Configuración de análisis
        min_cycle_duration = config.get('min_cycle_duration', 2.0)  # mínimo 2 segundos
        max_cycle_duration = config.get('max_cycle_duration', 60.0)  # máximo 60 segundos
        frame_skip = config.get('frame_skip', 3)  # procesar cada 3 frames
        
        # Estructuras para almacenar datos
        frame_data = []
        cycle_candidates = []
        
        # Procesar video frame por frame
        frame_idx = 0
        while True:
            ret, frame = cap.read()
            if not ret:
                break
                
            # Saltar frames para optimizar procesamiento
            if frame_idx % frame_skip != 0:
                frame_idx += 1
                continue
                
            # Detectar pose
            pose_data = self.detect_pose(frame)
            
            if pose_data:
                # Calcular características de movimiento
                motion_features = self.motion_detector.extract_features(
                    pose_data, frame_idx / fps
                )
                
                # Almacenar datos del frame
                frame_data.append({
                    'frame': frame_idx,
                    'time': frame_idx / fps,
                    'pose': pose_data,
                    'motion': motion_features
                })
            
            frame_idx += 1
            
            # Mostrar progreso cada 100 frames
            if frame_idx % 100 == 0:
                progress = (frame_idx / frame_count) * 100
                logger.info(f"Progreso: {progress:.1f}%")
        
        cap.release()
        
        logger.info(f"Procesados {len(frame_data)} frames válidos")
        
        # Detectar ciclos
        cycles = self.cycle_detector.detect_cycles(
            frame_data, 
            min_cycle_duration, 
            max_cycle_duration
        )
        
        # Generar resultados
        results = {
            'video_info': {
                'duration': duration,
                'fps': fps,
                'frame_count': frame_count,
                'width': width,
                'height': height
            },
            'processed_frames': len(frame_data),
            'cycles': cycles,
            'analysis_config': config,
            'analysis_time': datetime.now().isoformat()
        }
        
        logger.info(f"Análisis completado: {len(cycles)} ciclos detectados")
        return results
    
    def detect_pose(self, frame: np.ndarray) -> Dict:
        """
        Detecta pose en un frame usando MediaPipe
        """
        # Convertir BGR a RGB
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        
        # Procesar con MediaPipe
        results = self.pose.process(rgb_frame)
        
        if not results.pose_landmarks:
            return None
            
        # Extraer coordenadas de landmarks
        pose_data = {}
        landmarks = results.pose_landmarks.landmark
        
        # Obtener coordenadas de puntos del torso
        for landmark_name in self.body_landmarks:
            if landmark_name in self.body_landmarks:
                idx = self.body_landmarks[landmark_name]
                if idx < len(landmarks):
                    pose_data[landmark_name] = {
                        'x': landmarks[idx].x,
                        'y': landmarks[idx].y,
                        'z': landmarks[idx].z,
                        'visibility': landmarks[idx].visibility
                    }
        
        # Calcular características adicionales
        pose_data['torso_center'] = self._calculate_torso_center(pose_data)
        pose_data['body_orientation'] = self._calculate_body_orientation(pose_data)
        pose_data['stability_score'] = self._calculate_stability_score(pose_data)
        
        return pose_data
    
    def _calculate_torso_center(self, pose_data: Dict) -> Dict:
        """Calcula el centro del torso"""
        points = ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip']
        coords = []
        
        for point in points:
            if point in pose_data:
                coords.append([
                    pose_data[point]['x'],
                    pose_data[point]['y']
                ])
        
        if coords:
            coords = np.array(coords)
            return {
                'x': float(np.mean(coords[:, 0])),
                'y': float(np.mean(coords[:, 1]))
            }
        return {'x': 0.5, 'y': 0.5}
    
    def _calculate_body_orientation(self, pose_data: Dict) -> float:
        """Calcula la orientación del cuerpo"""
        if 'left_shoulder' in pose_data and 'right_shoulder' in pose_data:
            left_shoulder = pose_data['left_shoulder']
            right_shoulder = pose_data['right_shoulder']
            
            angle = math.atan2(
                right_shoulder['y'] - left_shoulder['y'],
                right_shoulder['x'] - left_shoulder['x']
            )
            return float(angle)
        return 0.0
    
    def _calculate_stability_score(self, pose_data: Dict) -> float:
        """Calcula un puntaje de estabilidad de la pose"""
        key_points = ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip']
        
        stabilities = []
        for point in key_points:
            if point in pose_data:
                visibility = pose_data[point]['visibility']
                stability = 1.0 if visibility > 0.7 else visibility
                stabilities.append(stability)
        
        return float(np.mean(stabilities)) if stabilities else 0.0


class MotionDetector:
    """Detector de características de movimiento"""
    
    def __init__(self):
        self.previous_pose = None
        self.motion_history = []
    
    def extract_features(self, pose_data: Dict, timestamp: float) -> Dict:
        """Extrae características de movimiento de la pose"""
        features = {
            'timestamp': timestamp,
            'position': pose_data.get('torso_center', {'x': 0.5, 'y': 0.5}),
            'orientation': pose_data.get('body_orientation', 0.0),
            'stability': pose_data.get('stability_score', 0.0)
        }
        
        # Calcular movimiento si hay pose anterior
        if self.previous_pose:
            displacement = self._calculate_displacement(
                self.previous_pose.get('torso_center', {'x': 0.5, 'y': 0.5}),
                features['position']
            )
            
            rotation = self._calculate_rotation_change(
                self.previous_pose.get('body_orientation', 0.0),
                features['orientation']
            )
            
            features.update({
                'displacement': displacement,
                'rotation_change': rotation,
                'movement_intensity': math.sqrt(displacement ** 2 + rotation ** 2)
            })
        
        self.previous_pose = pose_data
        return features
    
    def _calculate_displacement(self, pos1: Dict, pos2: Dict) -> float:
        """Calcula el desplazamiento entre dos posiciones"""
        dx = pos2['x'] - pos1['x']
        dy = pos2['y'] - pos1['y']
        return math.sqrt(dx * dx + dy * dy)
    
    def _calculate_rotation_change(self, angle1: float, angle2: float) -> float:
        """Calcula el cambio de rotación normalizado"""
        diff = abs(angle2 - angle1)
        # Normalizar a [0, π]
        while diff > math.pi:
            diff -= 2 * math.pi
        return abs(diff)


class CycleDetector:
    """Detector de ciclos repetitivos en operaciones"""
    
    def __init__(self):
        self.min_cycle_frames = 30  # mínimo de frames por ciclo
        self.max_cycle_frames = 1800  # máximo de frames por ciclo (60s a 30fps)
    
    def detect_cycles(self, frame_data: List[Dict], min_duration: float, max_duration: float) -> List[Dict]:
        """
        Detecta ciclos repetitivos usando análisis de patrones de movimiento
        """
        if len(frame_data) < 2:
            return []
        
        # Extraer series temporales de características
        timestamps = [data['time'] for data in frame_data]
        positions = [data['motion']['position'] for data in frame_data]
        movements = [data['motion'].get('movement_intensity', 0) for data in frame_data]
        
        # Detectar puntos de inicio y fin de movimientos
        movement_peaks = self._find_movement_peaks(movements)
        
        # Agrupar movimientos en ciclos
        cycles = self._group_movements_into_cycles(
            frame_data, movement_peaks, min_duration, max_duration
        )
        
        # Validar y refinar ciclos
        validated_cycles = []
        for cycle in cycles:
            validated_cycle = self._validate_cycle(cycle, frame_data)
            if validated_cycle:
                validated_cycles.append(validated_cycle)
        
        return validated_cycles
    
    def _find_movement_peaks(self, movements: List[float]) -> List[int]:
        """Encuentra picos de movimiento significativos"""
        if len(movements) < 10:
            return []
        
        # Aplicar filtro para suavizar la señal
        smoothed_movements = self._smooth_signal(movements)
        
        # Encontrar picos con propiedades mínimas
        peaks, properties = find_peaks(
            smoothed_movements,
            height=np.mean(smoothed_movements) + np.std(smoothed_movements) * 0.5,
            distance=30,  # mínimo 30 frames entre picos
            width=10      # ancho mínimo del pico
        )
        
        return peaks.tolist()
    
    def _smooth_signal(self, signal: List[float], window_size: int = 10) -> List[float]:
        """Suaviza una señal usando ventana móvil"""
        if len(signal) < window_size:
            return signal
        
        smoothed = []
        for i in range(len(signal)):
            start_idx = max(0, i - window_size // 2)
            end_idx = min(len(signal), i + window_size // 2 + 1)
            window = signal[start_idx:end_idx]
            smoothed.append(np.mean(window))
        
        return smoothed
    
    def _group_movements_into_cycles(self, frame_data: List[Dict], peaks: List[int], 
                                   min_duration: float, max_duration: float) -> List[Dict]:
        """Agrupa movimientos en ciclos potenciales"""
        cycles = []
        
        if len(peaks) < 2:
            return cycles
        
        # Crear ciclos entre picos consecutivos
        for i in range(len(peaks) - 1):
            start_idx = peaks[i]
            end_idx = peaks[i + 1]
            
            start_time = frame_data[start_idx]['time']
            end_time = frame_data[end_idx]['time']
            duration = end_time - start_time
            
            # Verificar duración del ciclo
            if min_duration <= duration <= max_duration:
                cycles.append({
                    'start_frame': frame_data[start_idx]['frame'],
                    'end_frame': frame_data[end_idx]['frame'],
                    'start_time': start_time,
                    'end_time': end_time,
                    'duration': duration,
                    'confidence': self._calculate_cycle_confidence(
                        frame_data[start_idx:end_idx + 1]
                    )
                })
        
        return cycles
    
    def _calculate_cycle_confidence(self, cycle_data: List[Dict]) -> float:
        """Calcula el nivel de confianza de un ciclo detectado"""
        if len(cycle_data) < 10:
            return 0.5
        
        # Factores de confianza
        stability_scores = [data['motion']['stability'] for data in cycle_data]
        movement_intensities = [data['motion'].get('movement_intensity', 0) for data in cycle_data]
        
        # Estabilidad promedio
        avg_stability = np.mean(stability_scores)
        
        # Variabilidad de movimiento (menor es mejor)
        movement_variance = np.var(movement_intensities)
        normalized_variance = min(movement_variance, 1.0)
        
        # Combinar factores
        confidence = (
            avg_stability * 0.4 +  # 40% estabilidad
            (1 - normalized_variance) * 0.3 +  # 30% consistencia
            min(len(cycle_data) / 100.0, 1.0) * 0.3  # 30% duración suficiente
        )
        
        return max(0.0, min(1.0, confidence))
    
    def _validate_cycle(self, cycle: Dict, frame_data: List[Dict]) -> Dict:
        """Valida y refina un ciclo detectado"""
        # Verificar que el ciclo tenga datos suficientes
        duration = cycle['duration']
        if duration < 1.0 or duration > 120.0:  # 1-120 segundos
            return None
        
        # Calcular estadísticas adicionales
        cycle['worker_id'] = 1  # Por ahora un solo trabajador
        cycle['validated'] = False
        
        return cycle


def main():
    """Función principal"""
    parser = argparse.ArgumentParser(description='Análisis de video industrial')
    parser.add_argument('video_path', help='Ruta al video a analizar')
    parser.add_argument('analysis_id', help='ID del análisis')
    parser.add_argument('config', help='Configuración JSON del análisis')
    
    args = parser.parse_args()
    
    try:
        # Cargar configuración
        config = json.loads(args.config)
        
        # Crear analizador
        analyzer = IndustrialVideoAnalyzer()
        
        # Analizar video
        results = analyzer.analyze_video(args.video_path, config)
        
        # Imprimir resultados
        print(json.dumps(results, indent=2))
        
    except Exception as e:
        logger.error(f"Error en análisis: {str(e)}")
        print(json.dumps({"error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()