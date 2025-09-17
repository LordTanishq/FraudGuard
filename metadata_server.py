
from xmlrpc.server import SimpleXMLRPCServer
import json
import os
import logging

logging.basicConfig(level=logging.INFO)

class MetadataServer:
    def __init__(self, host='localhost', port=8000, dump_file='metadata.json'):
        self.files = {}
        self.dump_file = dump_file
        self._load_metadata()

    def _load_metadata(self):
        if os.path.exists(self.dump_file):
            with open(self.dump_file, 'r') as f:
                self.files = json.load(f)
            print(f"Metadata loaded from {self.dump_file}")

    def _dump_metadata(self):
        with open(self.dump_file, 'w') as f:
            json.dump(self.files, f, indent=4)

    def register_file(self, filename, num_chunks, chunk_locations):
        """
        Registers a new file and its chunk locations.
        """
        logging.info(f"Registering file: {filename}")
        if filename in self.files:
            logging.warning(f"File '{filename}' already exists.")
            return f"File '{filename}' already exists."
        self.files[filename] = {
            'num_chunks': num_chunks,
            'chunks': chunk_locations
        }
        self._dump_metadata()
        print(f"Registered file: {filename}")
        return f"File '{filename}' registered successfully."

    def get_file_info(self, filename):
        """
        Returns the chunk information for a given file.
        """
        logging.info(f"Request for file info: {filename}")
        if filename not in self.files:
            logging.warning(f"File not found: {filename}")
            return None
        return self.files[filename]

    def list_files(self):
        """
        Returns a list of all registered files.
        """
        logging.info("Request to list files")
        return list(self.files.keys())

def run_metadata_server(host='localhost', port=8000):
    server = SimpleXMLRPCServer((host, port), allow_none=True)
    server.register_instance(MetadataServer(host, port))

    # Set up logging to see the output from our methods
    handler = logging.StreamHandler()
    handler.setLevel(logging.INFO)
    server.log = logging.getLogger("XMLRPC")
    server.log.addHandler(handler)
    server.log.setLevel(logging.INFO)
    print(f"Metadata server listening on http://{host}:{port}")
    server.serve_forever()

if __name__ == "__main__":
    run_metadata_server()
