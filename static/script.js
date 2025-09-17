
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
                fetchAndRenderDistribution();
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
            const loadingSpinner = document.getElementById('loading-spinner');
            resultsContainer.innerHTML = '';
            loadingSpinner.classList.remove('hidden');

            try {
                const response = await fetch(`/detect_fraud/${filename}`);
                const results = await response.json();

                loadingSpinner.classList.add('hidden');

                if (response.ok) {
                    if (results.length === 0) {
                        resultsContainer.innerHTML = '<div class="text-center py-4"><p class="text-lg text-green-500">No suspicious transactions found.</p></div>';
                        return;
                    }

                    results.forEach((tx, index) => {
                        const card = document.createElement('div');
                        card.className = 'bg-white p-6 rounded-lg shadow-lg border-l-4 border-red-500 fade-in';
                        card.style.animationDelay = `${index * 0.1}s`;
                        card.innerHTML = `
                            <div class="flex justify-between items-center mb-2">
                                <span class="text-sm font-semibold text-gray-600">Transaction ID</span>
                                <span class="px-2 py-1 text-xs font-bold text-red-800 bg-red-200 rounded-full">Suspicious</span>
                            </div>
                            <p class="text-lg font-mono text-gray-800">${tx.transaction_id}</p>
                            <div class="mt-4">
                                <p class="text-sm font-semibold text-gray-600">Reason</p>
                                <p class="text-md text-gray-700">${tx.reason}</p>
                            </div>
                        `;
                        resultsContainer.appendChild(card);
                    });
                } else {
                    resultsContainer.innerHTML = `<div class="text-center py-4"><p class="text-lg text-red-500">Error: ${results.error}</p></div>`;
                }
            } catch (error) {
                loadingSpinner.classList.add('hidden');
                resultsContainer.innerHTML = '<div class="text-center py-4"><p class="text-lg text-red-500">An error occurred during fraud detection.</p></div>';
                console.error('Fraud detection error:', error);
            }
        }
    });

    // Initial fetch of files
    fetchFiles();
    fetchAndRenderDistribution();
});

let distributionChart = null;

async function fetchAndRenderDistribution() {
    try {
        const response = await fetch('/file_distribution');
        const distributionData = await response.json();

        const ctx = document.getElementById('distribution-chart').getContext('2d');

        const datasets = [];
        const labels = Object.keys(distributionData);

        const serverUrls = Object.keys(Object.values(distributionData)[0] || {});

        serverUrls.forEach((serverUrl, index) => {
            const data = labels.map(label => distributionData[label][serverUrl] || 0);
            datasets.push({
                label: `Data Server ${index + 1}`,
                data: data,
                backgroundColor: `rgba(${50 + index * 50}, ${150 - index * 30}, ${255 - index * 50}, 0.6)`,
                borderColor: `rgba(${50 + index * 50}, ${150 - index * 30}, ${255 - index * 50}, 1)`,
                borderWidth: 1
            });
        });

        if (distributionChart) {
            distributionChart.destroy();
        }

        distributionChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: datasets
            },
            options: {
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Number of Chunks'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Files'
                        }
                    }
                }
            }
        });

    } catch (error) {
        console.error('Error fetching or rendering file distribution:', error);
    }
}
