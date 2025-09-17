
from flask import Flask, request, jsonify, render_template
from xmlrpc.client import ServerProxy, Binary
import os
import uuid
import csv
from concurrent.futures import ThreadPoolExecutor
import traceback
import logging

logging.basicConfig(level=logging.INFO)

app = Flask(__name__)

# --- Configuration ---
METADATA_SERVER_URL = "http://localhost:8000"
DATA_SERVER_URLS = [
    "http://localhost:8001",
    "http://localhost:8002",
    "http://localhost:8003"
]
CHUNK_SIZE = 1024  # 1 KB

# --- RPC Clients ---

data_servers = [ServerProxy(url) for url in DATA_SERVER_URLS]

# --- Fraud Detection Rules ---
HIGH_VALUE_THRESHOLD = 5000
SUSPICIOUS_LOCATIONS = ['nigeria', 'romania', 'russia']

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400

    metadata_server = ServerProxy(METADATA_SERVER_URL)

    filename = file.filename
    file_content = file.read()
    chunks = [file_content[i:i + CHUNK_SIZE] for i in range(0, len(file_content), CHUNK_SIZE)]

    chunk_locations = {}
    for i, chunk in enumerate(chunks):
        chunk_id = str(uuid.uuid4())
        data_server_index = i % len(DATA_SERVER_URLS)
        logging.info(f"Storing chunk {i} on data server {data_server_index}")
        data_server = ServerProxy(DATA_SERVER_URLS[data_server_index])
        data_server.store_chunk(chunk_id, Binary(chunk))
        chunk_locations[str(i)] = {
            'chunk_id': chunk_id,
            'data_server': DATA_SERVER_URLS[data_server_index]
        }

    metadata_server.register_file(filename, len(chunks), chunk_locations)

    return jsonify({'message': f'File {filename} uploaded successfully'}), 200

@app.route('/files', methods=['GET'])
def get_files():
    metadata_server = ServerProxy(METADATA_SERVER_URL)
    try:
        files = metadata_server.list_files()
        return jsonify(files)
    except Exception as e:
        return jsonify({'error': traceback.format_exc()}), 500

def fetch_and_process_chunk(chunk_info):
    chunk_id = chunk_info['chunk_id']
    data_server_url = chunk_info['data_server']
    data_server = ServerProxy(data_server_url)
    chunk_data = data_server.retrieve_chunk(chunk_id).data.decode('utf-8', errors='ignore')

    reader = csv.reader(chunk_data.splitlines())
    
    suspicious_transactions = []

    logging.info(f"Processing chunk {chunk_id}")

    for i, row in enumerate(reader):
        try:
            logging.info(f"Processing row: {row}")
            transaction_id, _, _, amount, location = row
            amount = float(amount)

            if amount > HIGH_VALUE_THRESHOLD:
                logging.info(f"High value transaction found: {transaction_id}")
                suspicious_transactions.append({
                    'transaction_id': transaction_id,
                    'reason': f'High value transaction: {amount}'
                })
            if location.lower() in SUSPICIOUS_LOCATIONS:
                logging.info(f"Suspicious location found: {transaction_id}")
                suspicious_transactions.append({
                    'transaction_id': transaction_id,
                    'reason': f'Suspicious location: {location}'
                })
        except (ValueError, IndexError) as e:
            logging.warning(f"Skipping malformed row {i}: {row}. Error: {e}")
            pass

    return suspicious_transactions

@app.route('/detect_fraud/<filename>', methods=['GET'])
def detect_fraud(filename):
    metadata_server = ServerProxy(METADATA_SERVER_URL)
    try:
        file_info = metadata_server.get_file_info(filename)
        if not file_info:
            return jsonify({'error': 'File not found'}), 404

        # Sort chunks by index to process them in order
        sorted_chunks = sorted(file_info['chunks'].items(), key=lambda item: int(item[0]))
        chunks_info = [item[1] for item in sorted_chunks]

        with ThreadPoolExecutor(max_workers=len(data_servers)) as executor:
            results = list(executor.map(fetch_and_process_chunk, chunks_info))

        suspicious_transactions = [item for sublist in results for item in sublist]

        return jsonify(suspicious_transactions)

    except Exception as e:
        return jsonify({'error': traceback.format_exc()}), 500

@app.route('/file_distribution', methods=['GET'])
def get_file_distribution():
    metadata_server = ServerProxy(METADATA_SERVER_URL)
    try:
        files = metadata_server.list_files()
        distribution = {}
        for filename in files:
            file_info = metadata_server.get_file_info(filename)
            if file_info:
                dist = {server: 0 for server in DATA_SERVER_URLS}
                for chunk in file_info['chunks'].values():
                    dist[chunk['data_server']] += 1
                distribution[filename] = dist
        return jsonify(distribution)
    except Exception as e:
        return jsonify({'error': traceback.format_exc()}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
