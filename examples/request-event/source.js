document
	.getElementById('event-demo')
	.addEventListener('lazy-img:loaded', (e) => {
		console.log('Image created; request may begin:', e.detail.src);
	});
