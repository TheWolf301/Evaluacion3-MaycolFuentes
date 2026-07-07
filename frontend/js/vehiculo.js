$(document).ready(function () {
    cargarInfoUsuarios();

    // Escuchamos cuando se envíe el formulario
    $('#formVehiculo').on('submit', function (evento) {
        evento.preventDefault();
        guardarVehiculo();
    });
});

async function cargarInfoUsuarios() {
    try {
        const respuesta = await fetch('http://localhost:3000/obtenerUsuarios');
        const usuarios = await respuesta.json();

        const select = $('#selectUsuario');
        select.empty(); // Limpia opciones antiguas
        select.append('<option value="">-- Seleccione un usuario de la lista --</option>');

        $.each(usuarios, function (index, usuario) {
            // Mongoose a veces devuelve el id como _id
            const idReal = usuario._id || usuario.id;
            select.append($('<option>', {
                value: idReal, 
                text: `${usuario.nombre} - (RUT: ${usuario.rut})`
            }));
        });
    } catch (error) {
        console.log('Error al cargar la lista de usuarios: ', error);
    }
}

async function guardarVehiculo() {
    const payloadVehiculo = {
        usuario: $('#selectUsuario').val(),
        patente: $('#inputPatente').val().trim(),
        marca: $('#inputMarca').val().trim(),
        modelo: $('#inputModelo').val().trim(),
        
        // ARREGLADO: 'año' se envía exactamente igual a como lo espera tu backend Schema
        año: parseInt($('#inputAño').val()),
        
        tipoCombustible: $('#inputCombustible').val(),
        transmision: $('#inputTransmision').val(),
        kilometraje: parseInt($('#inputKilometraje').val())
    };

    try {
        const respuesta = await fetch('http://localhost:3000/guardarVehiculo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payloadVehiculo)
        });

        if (respuesta.ok) {
            alert('¡Vehículo guardado de forma exitosa!');
            window.location.href = './listado.html'; 
        } else {
            const err = await respuesta.json();
            alert('Error al registrar vehículo: ' + (err.message || err.error || JSON.stringify(err)));
        }
    } catch (error) {
        console.error("Error en la conexión fetch:", error);
        alert('No se pudo conectar con el servidor.');
    }
}