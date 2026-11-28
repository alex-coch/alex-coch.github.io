for (const image of document.querySelectorAll('img[data-plot-data]')) {
  const plot = document.createElement('span');
  plot.className = 'ml-plot';
  image.before(plot);
  plot.append(image);

  for (const insets of image.dataset.plotData.split(';')) {
    const data = document.createElement('img');
    data.className = 'ml-plot-data';
    data.src = image.src;
    data.alt = '';
    data.loading = image.loading;
    data.setAttribute('aria-hidden', 'true');
    data.style.clipPath = 'inset(' + insets + ')';
    plot.append(data);
  }
}
