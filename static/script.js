
document.addEventListener('DOMContentLoaded', () => {
    const uploadForm = document.getElementById('upload-form');
    const fileInput = document.getElementById('file-input');
    const uploadStatus = document.getElementById('upload-status');
    const fileList = document.getElementById('file-list');
    const resultsContainer = document.getElementById('results-container');

    // Fetch and display the list of uploaded files
    const fetchFiles = async () => {
        try {
            const response = await fetch('/files');
            const files = await response.json();
            fileList.innerHTML = '';
            if (files.length === 0) {
                fileList.innerHTML = '<p class="text-gray-500">No files uploaded yet.</p>';
            }
            files.forEach(file => {
                const li = document.createElement('li');
                li.className = 'flex justify-between items-center p-2 bg-gray-50 rounded';
                li.innerHTML = `
                    <span>${file}</span>
                    <button class="detect-fraud-btn bg-red-500 text-white px-4 py-1 rounded-full hover:bg-red-600 transition-colors" data-filename="${file}">Detect Fraud</button>
                `;
                fileList.appendChild(li);
            });
        } catch (error) {
            fileList.innerHTML = '<p class="text-red-500">Error fetching files.</p>';
            console.error('Error fetching files:', error);
        }
    };

    // Handle file upload
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const file = fileInput.files[0];
        if (!file) {
            uploadStatus.innerHTML = '<p class="text-red-500">Please select a file to upload.</p>';
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        uploadStatus.innerHTML = '<p class="text-blue-500">Uploading...</p>';

        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (response.ok) {
                uploadStatus.innerHTML = `<p class="text-green-500">${result.message}</p>`;
                fetchFiles(); // Refresh the file list
            } else {
                uploadStatus.innerHTML = `<p class="text-red-500">${result.error}</p>`;
            }
        } catch (error) {
            uploadStatus.innerHTML = '<p class="text-red-500">An error occurred during upload.</p>';
            console.error('Upload error:', error);
        }
    });

    // Handle fraud detection
    fileList.addEventListener('click', async (e) => {
        if (e.target.classList.contains('detect-fraud-btn')) {
            const filename = e.target.dataset.filename;
            resultsContainer.innerHTML = '<p class="text-blue-500">Detecting fraud...</p>';

            try {
                const response = await fetch(`/detect_fraud/${filename}`);
                const results = await response.json();

                if (response.ok) {
                    resultsContainer.innerHTML = '';
                    if (results.length === 0) {
                        resultsContainer.innerHTML = '<p class="text-green-500">No suspicious transactions found.</p>';
                        return;
                    }

                    const table = document.createElement('table');
                    table.className = 'min-w-full bg-white';
                    table.innerHTML = `
                        <thead class="bg-gray-800 text-white">
                            <tr>
                                <th class="w-1/2 text-left py-3 px-4 uppercase font-semibold text-sm">Transaction ID</th>
                                <th class="w-1/2 text-left py-3 px-4 uppercase font-semibold text-sm">Reason</th>
                            </tr>
                        </thead>
                        <tbody class="text-gray-700"></tbody>
                    `;

                    const tbody = table.querySelector('tbody');
                    results.forEach(tx => {
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td class="text-left py-3 px-4">${tx.transaction_id}</td>
                            <td class="text-left py-3 px-4">${tx.reason}</td>
                        `;
                        tbody.appendChild(row);
                    });

                    resultsContainer.appendChild(table);
                } else {
                    resultsContainer.innerHTML = `<p class="text-red-500">Error: ${results.error}</p>`;
                }
            } catch (error) {
                resultsContainer.innerHTML = '<p class="text-red-500">An error occurred during fraud detection.</p>';
                console.error('Fraud detection error:', error);
            }
        }
    });

    // Initial fetch of files
    fetchFiles();
});
