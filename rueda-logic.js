// SCAA Flavor Wheel Logic (ECharts)
function initFlavorWheel() {
  const chartDom = document.getElementById('flavor-wheel-container');
  if (!chartDom) return;
  const myChart = echarts.init(chartDom);

  const data = [{
    name: 'Sabores\nPositivos',
    itemStyle: { color: '#8ED980' },
    children: [
      {
        name: 'Enzimático',
        itemStyle: { color: '#FCD34D' }, // Amarillo floral/frutal
        children: [
          {
            name: 'Floral',
            itemStyle: { color: '#F472B6' }, // Rosado
            children: [
              { name: 'Manzanilla', value: 1, itemStyle: { color: '#FBCFE8' } },
              { name: 'Rosa', value: 1, itemStyle: { color: '#F9A8D4' } },
              { name: 'Jazmín', value: 1, itemStyle: { color: '#FDF4FF' } }
            ]
          },
          {
            name: 'Frutal',
            itemStyle: { color: '#EF4444' }, // Rojo
            children: [
              {
                name: 'Baya',
                itemStyle: { color: '#BE123C' },
                children: [
                  { name: 'Mora', value: 1 },
                  { name: 'Frambuesa', value: 1 },
                  { name: 'Fresa', value: 1 }
                ]
              },
              {
                name: 'Cítrico',
                itemStyle: { color: '#F59E0B' },
                children: [
                  { name: 'Limón', value: 1, itemStyle: { color: '#FDE047' } },
                  { name: 'Naranja', value: 1, itemStyle: { color: '#F97316' } },
                  { name: 'Toronja', value: 1, itemStyle: { color: '#FDA4AF' } }
                ]
              },
              {
                name: 'Fruta Seca',
                itemStyle: { color: '#78350F' },
                children: [
                  { name: 'Uva Pasa', value: 1 },
                  { name: 'Ciruela', value: 1 }
                ]
              }
            ]
          }
        ]
      },
      {
        name: 'Caramelización',
        itemStyle: { color: '#D97706' }, // Naranja oscuro/caramelo
        children: [
          {
            name: 'Nuez',
            itemStyle: { color: '#B45309' },
            children: [
              { name: 'Nuez Tostada', value: 1 },
              { name: 'Almendra', value: 1 },
              { name: 'Avellana', value: 1 }
            ]
          },
          {
            name: 'Dulce',
            itemStyle: { color: '#F59E0B' },
            children: [
              { name: 'Vainilla', value: 1, itemStyle: { color: '#FEF3C7' } },
              { name: 'Miel', value: 1, itemStyle: { color: '#FDE68A' } },
              { name: 'Jarabe de Maple', value: 1, itemStyle: { color: '#D97706' } }
            ]
          },
          {
            name: 'Chocolate',
            itemStyle: { color: '#451A03' },
            children: [
              { name: 'Chocolate Oscuro', value: 1 },
              { name: 'Cacao', value: 1 }
            ]
          }
        ]
      },
      {
        name: 'Destilación\nSeca',
        itemStyle: { color: '#7E22CE' }, // Morado
        children: [
          {
            name: 'Especiado',
            itemStyle: { color: '#B91C1C' },
            children: [
              { name: 'Clavo', value: 1 },
              { name: 'Canela', value: 1 },
              { name: 'Nuez Moscada', value: 1 }
            ]
          },
          {
            name: 'Resinoso',
            itemStyle: { color: '#166534' },
            children: [
              { name: 'Cedro', value: 1 },
              { name: 'Pino', value: 1 }
            ]
          }
        ]
      }
    ]
  }];

  const option = {
    series: {
      type: 'sunburst',
      data: data,
      radius: [0, '95%'],
      nodeClick: 'rootToNode',
      sort: null,
      emphasis: {
        focus: 'descendant'
      },
      label: {
        rotate: 'tangential', // Curves the text around the circle
        color: '#fff',
        fontWeight: 800,
        fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
        fontSize: 13,
        textBorderColor: 'rgba(0,0,0,0.9)', // Dark outline to make text pop
        textBorderWidth: 3,
        minAngle: 5 // Hide text if slice is too small
      },
      itemStyle: {
        borderColor: '#0a1c12', // Thick dark green border
        borderWidth: 4
      }
    },
    tooltip: {
      trigger: 'item',
      formatter: '{b}'
    }
  };

  myChart.setOption(option);
  window.addEventListener('resize', () => myChart.resize());
}
