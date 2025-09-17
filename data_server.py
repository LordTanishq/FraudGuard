
from xmlrpc.server import SimpleXMLRPCServer
from xmlrpc.client import Binary
import os
import sys

class DataServer:
    def __init__(self, data_dir='data'):
        self.data_dir = data_dir
        if not os.path.exists(self.data_dir):
            os.makedirs(self.data_dir)

    def store_chunk(self, chunk_id, chunk_data):
        """
        Stores a chunk of data on the data server.
        """
        try:
            filepath = os.path.join(self.data_dir, str(chunk_id))
            with open(filepath, 'wb') as f:
                f.write(chunk_data.data)
            print(f"Stored chunk: {chunk_id}")
            return True
        except Exception as e:
            print(f"Error storing chunk {chunk_id}: {e}")
            return False

    def retrieve_chunk(self, chunk_id):
        """
        Retrieves a chunk of data from the data server.
        """
        try:
            filepath = os.path.join(self.data_dir, str(chunk_id))
            with open(filepath, 'rb') as f:
                return Binary(f.read())
        except FileNotFoundError:
            print(f"Chunk not found: {chunk_id}")
            return None
        except Exception as e:
            print(f"Error retrieving chunk {chunk_id}: {e}")
            return None

def run_data_server(host='localhost', port=None):
    if port is None:
        if len(sys.argv) > 1:
            try:
                port = int(sys.argv[1])
            except ValueError:
                print("Invalid port number provided.")
                sys.exit(1)
        else:
            print("Port number must be provided as a command-line argument.")
            sys.exit(1)

    server = SimpleXMLRPCServer((host, port), allow_none=True)
    server.register_instance(DataServer(data_dir=f"data_{port}"))
    print(f"Data server listening on http://{host}:{port}")
    server.serve_forever()

if __name__ == "__main__":
    run_data_server()
