function calcularNetoMensual(salarioBrutoAnual) {
  const netoAnual = salarioBrutoAnual * 0.85;
  return netoAnual / 12;
}

function mediaDesempeno(evals) {
  const suma = evals.reduce((a, b) => a + b, 0);
  return suma / evals.length;
}

function textoEstado(estado) {
  return estado === 'activo' ? 'Activo' : 'Baja';
}

function filtrarEmpleados() {
  const depto = document.getElementById('filtroDepartamento').value;
  const estado = document.getElementById('filtroEstado').value;

  return empleados.filter(emp => {
    const okDepto = (depto === 'Todos') || emp.depto === depto;
    const okEstado = (estado === 'Todos') || emp.estado === estado;
    return okDepto && okEstado;
  });
}

let chart; 

function actualizarTablaYGrafico() {
  const tbody = document.getElementById('cuerpoTabla');
  tbody.innerHTML = '';

  const filtrados = filtrarEmpleados();

  let gastoMensualTotal = 0;
  let sumaNotas = 0;

  const nombres = [];
  const salariosBrutos = [];
  const notasMedias = [];

  filtrados.forEach(emp => {
    const netoMensual = calcularNetoMensual(emp.salario);
    const notaMedia = mediaDesempeno(emp.evaluaciones);

    gastoMensualTotal += netoMensual;
    sumaNotas += notaMedia;

    nombres.push(emp.nombre);
    salariosBrutos.push(emp.salario);
    notasMedias.push(notaMedia);

    const tdDepto = document.createElement('td');
    tdDepto.textContent = emp.depto;
    switch(emp.depto) {
      case 'IT':
        tdDepto.style.backgroundColor = '#e3f2fd';  
        break;
      case 'Marketing':
        tdDepto.style.backgroundColor = '#fadefd';  
        break;
      case 'Ventas':
        tdDepto.style.backgroundColor = '#fff3e0'; 
        break;
      default:
        tdDepto.style.backgroundColor = '#f5f5f5';  
    }

    const tdNota = document.createElement('td');
    tdNota.textContent = notaMedia.toFixed(2);
    if (notaMedia < 5) {
      tdNota.style.backgroundColor = '#ffebee';  
    } else if (notaMedia > 8) {
      tdNota.style.backgroundColor = '#e1f5e1';  
    }

    const tr = document.createElement('tr');

    tr.innerHTML = `
      <td>${emp.nombre}</td>
      <td>${emp.cargo}</td>
      <td>${netoMensual.toFixed(2)} €</td>
      <td>${textoEstado(emp.estado)}</td>
    `;
    
    tr.insertBefore(tdDepto, tr.children[2]); 
    tr.insertBefore(tdNota, tr.children[4]);   

    tbody.appendChild(tr);
  });

  document.getElementById('kpiGasto').textContent =
    gastoMensualTotal.toFixed(2) + ' €';
  document.getElementById('kpiNota').textContent =
    filtrados.length ? (sumaNotas / filtrados.length).toFixed(2) : '0';

  const ctx = document.getElementById('grafico').getContext('2d');
  if (chart) {
    chart.destroy();
  }
  chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: nombres,
      datasets: [
        {
          type: 'bar',
          label: 'Salario bruto anual',
          data: salariosBrutos,
          backgroundColor: 'rgba(54, 162, 235, 0.6)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1,
          yAxisID: 'y'
        },
        {
          type: 'line',
          label: 'Nota media desempeño',
          data: notasMedias,
          borderColor: 'rgba(255, 99, 132, 1)',
          backgroundColor: 'rgba(255, 99, 132, 0.3)',
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      interaction: { mode: 'index', intersect: false },
      scales: {
        y: { position: 'left', title: { display: true, text: 'Salario bruto' } },
        y1: { position: 'right', title: { display: true, text: 'Nota media' }, min: 0, max: 10, grid: { drawOnChartArea: false } }
      }
    }
  });
}

async function exportarPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a4');

  // Encabezado
  const logoAncho = 30;
  // Si tienes un logo en base64 podrías añadirlo aquí con doc.addImage(...)
  doc.setFontSize(16);
  doc.text('Empresa Ficticia', 10 + logoAncho + 5, 15);
  doc.setFontSize(12);
  const fecha = new Date().toLocaleString();
  const titulo = 'Informe Nóminas';
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.text(titulo, pageWidth - 80, 10);
  doc.text(fecha, pageWidth - 80, 16);

  // Preparar datos tabla (los mismos filtrados que en pantalla)
  const filtrados = filtrarEmpleados();

  const body = filtrados.map(emp => {
    const netoMensual = calcularNetoMensual(emp.salario);
    const notaMedia = mediaDesempeno(emp.evaluaciones);
    return [
      emp.nombre,
      emp.cargo,
      emp.depto,
      netoMensual.toFixed(2) + ' €',
      notaMedia.toFixed(2),
      textoEstado(emp.estado),
      notaMedia  
    ];
  });

  doc.autoTable({
    startY: 22,
    head: [[
      'Nombre',
      'Cargo',
      'Departamento',
      'Neto Mensual',
      'Desempeño Medio',
      'Estado',
      'notaOculta'
    ]],
    body,
    styles: { fontSize: 9 },
    columnStyles: {
      5: { cellWidth: 0 } // ocultar columna notaOculta
    },
    didParseCell: function (data) {
      if (data.section === 'body') {
        const nota = parseFloat(data.row.raw[5]);
        if (nota < 5) {
          data.cell.styles.fillColor = [255, 200, 200]; // rojo suave
        }
      }
    }
  });

  // Captura del gráfico al final
  const canvas = document.getElementById('grafico');
  const imgData = canvas.toDataURL('image/png', 1.0);
  let finalY = doc.lastAutoTable.finalY || 22;
  finalY += 10;
  const imgWidth = pageWidth - 20;
  const imgHeight = (canvas.height / canvas.width) * imgWidth;
  doc.addImage(imgData, 'PNG', 10, finalY, imgWidth, imgHeight);

  doc.save('informe_nominas.pdf');
}

// Listeners
document.addEventListener('DOMContentLoaded', () => {
  actualizarTablaYGrafico();
  document
    .getElementById('filtroDepartamento')
    .addEventListener('change', actualizarTablaYGrafico);
  document
    .getElementById('filtroEstado')
    .addEventListener('change', actualizarTablaYGrafico);
  document
    .getElementById('btnPdf')
    .addEventListener('click', exportarPDF);
});
