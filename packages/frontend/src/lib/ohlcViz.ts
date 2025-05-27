// Subscribe to the page store to get the form response
$: {
	const unsubscribe = page.subscribe(($page) => {
		if ($page.form && $page.form.response) {
			eodData = $page.form.response;
			createChart();
		}
	});
	onDestroy(unsubscribe);
}

function createChart() {
	if (chart) {
		chart.destroy();
	}

	const ctx = document.getElementById('ohlcChart').getContext('2d');
	const labels = eodData.map((data) => data.date);
	const open = eodData.map((data) => data.open);
	const high = eodData.map((data) => data.high);
	const low = eodData.map((data) => data.low);
	const close = eodData.map((data) => data.close);

	chart = new Chart(ctx, {
		type: 'bar',
		data: {
			labels: labels,
			datasets: [
				{
					label: 'Open',
					data: open,
					backgroundColor: 'rgba(75, 192, 192, 0.2)',
					borderColor: 'rgba(75, 192, 192, 1)',
					borderWidth: 1
				},
				{
					label: 'High',
					data: high,
					backgroundColor: 'rgba(255, 206, 86, 0.2)',
					borderColor: 'rgba(255, 206, 86, 1)',
					borderWidth: 1
				},
				{
					label: 'Low',
					data: low,
					backgroundColor: 'rgba(54, 162, 235, 0.2)',
					borderColor: 'rgba(54, 162, 235, 1)',
					borderWidth: 1
				},
				{
					label: 'Close',
					data: close,
					backgroundColor: 'rgba(153, 102, 255, 0.2)',
					borderColor: 'rgba(153, 102, 255, 1)',
					borderWidth: 1
				}
			]
		},
		options: {
			scales: {
				y: {
					beginAtZero: true
				}
			}
		}
	});
}
