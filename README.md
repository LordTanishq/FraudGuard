

# Distributed Fraud Detection System

This project is a web-based Distributed Fraud Detection System that demonstrates the principles of a distributed file system. It allows users to upload large CSV transaction logs, which are then split into chunks and stored across multiple data servers. The system provides a simple interface to detect fraudulent transactions in parallel across the distributed data.

## Features

- **Web-Based UI:** A clean and modern web interface for file upload and fraud detection.
- **Distributed File System (DFS):** A lightweight, custom-built DFS in Python using XML-RPC.
- **Metadata Server:** Manages the mapping of files to their respective chunks.
- **Data Servers:** Store the file chunks and provide access to them.
- **Parallel Fraud Detection:** Scans for fraudulent transactions in parallel across the distributed chunks.
- **Easy to Deploy:** No complex dependencies like Hadoop or Docker. Runs on standard Python.

## System Architecture

The system consists of three main components:

1.  **Web Application (Flask):** The main entry point for users. It handles file uploads, chunking, and communication with the DFS.
2.  **Metadata Server:** A central server that keeps track of the file-to-chunk mappings.
3.  **Data Servers:** Multiple servers that store the actual file chunks.

```
+----------------+
|   Web Browser  |
+----------------+
        |
        | HTTP
        v
+----------------+
| Flask Web App  |
| (app.py)       |
+----------------+
        |         \
        | XML-RPC  \ XML-RPC
        v           v
+----------------+   +----------------+
| Metadata Server|
| (metadata_...)|
+----------------+   +----------------+
                     | Data Server 1  |
                     | (data_server.py)|
                     +----------------+
                     | Data Server 2  |
                     | (data_server.py)|
                     +----------------+
                     | Data Server 3  |
                     | (data_server.py)|
                     +----------------+
```

## Prerequisites

- Python 3.6 or higher
- Flask

## Setup and Installation

1.  **Clone the repository or download the source code.**

2.  **Install the required Python libraries:**

    ```bash
    pip install Flask
    ```

## Running the System

To run the system, you will need to open four separate command prompt or terminal windows.

**1. Start the Metadata Server:**

In the first terminal, run the following command:

```bash
python metadata_server.py
```

This will start the metadata server on `http://localhost:8000`.

**2. Start the Data Servers:**

In the next three terminals, run the following commands to start three data servers on different ports.

*   **Terminal 2:**

    ```bash
    python data_server.py 8001
    ```

*   **Terminal 3:**

    ```bash
    python data_server.py 8002
    ```

*   **Terminal 4:**

    ```bash
    python data_server.py 8003
    ```

This will create separate data storage directories (`data_8001`, `data_8002`, `data_8003`) for each data server.

**3. Start the Flask Web Application:**

In a fifth terminal, run the following command:

```bash
python app.py
```

This will start the web application on `http://localhost:5000`.

## How to Use

1.  **Open your web browser** and navigate to `http://localhost:5000`.

2.  **Upload a CSV file** using the file upload form. The CSV file should have the following columns: `transaction_id`, `user`, `amount`, `location`.

3.  **The uploaded file will appear** in the "Uploaded Files" list.

4.  **Click the "Detect Fraud" button** next to the file name to start the fraud detection process.

5.  **The results will be displayed** in the "Fraud Detection Results" section.

## Fraud Detection Rules

The following rules are used to detect suspicious transactions:

- **High-Value Transactions:** Transactions with an amount greater than 5000.
- **Suspicious Locations:** Transactions originating from the following locations: `nigeria`, `romania`, `russia`.
