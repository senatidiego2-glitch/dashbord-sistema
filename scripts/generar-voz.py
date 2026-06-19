import pyttsx3
import sys
import os

if len(sys.argv) < 3:
    print("Uso: python scripts/generar-voz.py <texto> <nombre-archivo> [voz]")
    print("\nVoces disponibles: HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Speech\\Voices\\Tokens\\")
    sys.exit(1)

texto = sys.argv[1]
nombre = sys.argv[2]
voz_nombre = sys.argv[3] if len(sys.argv) > 3 else None

engine = pyttsx3.init()

if voz_nombre:
    for voz in engine.getProperty('voices'):
        if voz_nombre.lower() in voz.name.lower():
            engine.setProperty('voice', voz.id)
            print(f"Usando voz: {voz.name}")
            break
    else:
        print(f"Voz no encontrada. Usando voz por defecto.")
else:
    voz = engine.getProperty('voices')[0]
    print(f"Usando voz: {voz.name}")

engine.setProperty('rate', 160)
engine.setProperty('volume', 0.9)

dir_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'sonidos')
os.makedirs(dir_path, exist_ok=True)
file_path = os.path.join(dir_path, nombre if nombre.endswith('.wav') else nombre + '.wav')

engine.save_to_file(texto, file_path)
engine.runAndWait()
print(f"OK - Audio generado: {file_path}")
