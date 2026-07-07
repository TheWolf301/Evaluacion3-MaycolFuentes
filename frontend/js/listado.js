window.onload = function () {
    obtenerUsuarios();
    obtenerVehiculos(); 
};

async function obtenerUsuarios() {
    try {
        const respuesta = await fetch('http://localhost:3000/obtenerUsuarios');
        const usuarios = await respuesta.json();

        new DataTable('#tablaUsuarios', {
            data: usuarios,
            columns: [
                { data: 'nombre' },
                { data: 'correo' },
                {
                    data: 'genero',
                    'render': function (data, type, row) {
                        let respuesta = '';
                        switch (data) {
                            case 'M':
                                respuesta = 'Masculino';
                                break;
                            case 'F':
                                respuesta = 'Femenino';
                                break;
                            case 'O':
                                respuesta = 'Otro';
                                break;
                        }
                        return respuesta;
                    }
                },
                { data: 'fechaNacimiento' },
                { data: 'gentilicio[0].nombre' }
            ]
        });
    } catch (error) {
        console.log('Error al obtener los datos de usuarios: ', error);
    }
}

async function obtenerVehiculos() {
    try {
        const respuesta = await fetch('http://localhost:3000/obtenerVehiculos');
        const vehiculos = await respuesta.json();

        new DataTable('#tablaVehiculos', {
            data: vehiculos,
            columns: [
                { data: 'patente' },
                { data: 'marca' },
                { data: 'modelo' },
                { data: 'año' },
                { data: 'datosUsuario.nombre', defaultContent: '<i>Sin dueño</i>' },
                { data: 'datosUsuario.rut', defaultContent: '<i>Sin RUT</i>' }
            ]
        });
    } catch (error) {
        console.log('Error al procesar los datos de vehículos: ', error);
    }
}

function cargarGenero(genero) {
    let respuesta = '';
    switch (genero) {
        case 'M':
            respuesta = 'Masculino';
            break;
        case 'F':
            respuesta = 'Femenino';
            break;
        case 'O':
            respuesta = 'Otro';
            break;
    }
    return respuesta;
}