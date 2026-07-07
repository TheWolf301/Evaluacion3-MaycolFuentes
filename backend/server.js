// Importar depedencias del backend, cada librería se almacenará en una constante
// La dependencia se almacenará como un objeto
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Iniciamos nuestra aplicación express
const aplicacion = express();
const puerto = 3000;

// Instanciamos las depedencias de nuetra aplicación
aplicacion.use(cors());
aplicacion.use(express.json());

// Conexion a MongoDB
mongoose.connect('mongodb://localhost:27017/IEI_N3_C2')
    .then(() => console.log('Conexión Exitosa!'))
    .catch((excepcion) => console.log('No ha sido posible conectarse a la DB: ', excepcion));

// Testear si efectivamente la APP está corriendo en el puerto especificado
const PORT = process.env.PORT || 3000;
aplicacion.listen(PORT, () => console.log(`Corriendo en el puerto: ${PORT}`));

const direccion = new mongoose.Schema({
    comuna: { type: String, required: true },
    calle: { type: String, required: true },
    numero: { type: String, required: true },
    departamento: String
}, { _id: false }); 

const usuario = new mongoose.Schema({
    nombre: { type: String, required: true },
    rut: { type: String, required: true, unique: true },
    correo: { type: String, required: true, unique: true },
    telefono: String,
    fechaNacimiento: { 
        type: Date, 
        required: true,
        validate: {
            validator: function(v) {
                return v && v < new Date(); 
            },
            message: 'La fecha de nacimiento debe ser menor a la fecha actual.'
        }
    },
    nacionalidad: { type: String, required: true }, 
    genero: { type: String, required: true, enum: ['M', 'F', 'O'] }, // Usamos las iniciales como pide la rúbrica
    direccion: { type: direccion, required: true }, // Objeto obligatorio
    contrasena: { type: String, required: true },
    fechaRegistro: { type: Date, default: Date.now }, // Automático
    activo: { type: Boolean, default: true } // Por defecto true
});

const Usuario = mongoose.model('Usuario', usuario, 'usuarios');

usuario.pre('save', async function(next) {
    if (!this.isModified('contrasena')) return next();
    try {
        const salt = await bcrypt.genSalt(10);
        this.contrasena = await bcrypt.hash(this.contrasena, salt);
        next();
    } catch (error) {
        next(error);
    }
});


const vehiculo = new mongoose.Schema({
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true }, 
    patente: { type: String, required: true, unique: true },
    marca: { type: String, required: true },
    modelo: { type: String, required: true },
    año: { type: Number, required: true },
    color: String,
    tipoCombustible: { type: String, required: true },
    transmision: { type: String, required: true },
    kilometraje: { type: Number, required: true },
    fechaRevisionTecnica: Date
});

const Vehiculo = mongoose.model('Vehiculo', vehiculo, 'vehiculos');

const pais = new mongoose.Schema({
    nombre: String,
    iso2: String,
    iso3: String,
    codigoPais: String,
    nacionalidad: String
});

const Pais = mongoose.model('Pais', pais, 'paises');

const comuna = new mongoose.Schema({
    codigo: String,
    nombre: String,
    region: String
});

const Comuna = mongoose.model('Comuna', comuna, 'comunas');

// Método POST para guardar datos de USUARIO
// Definimos el "ENDPOINT" o ruta final donde se canalizará la REQUEST (solicitud)
aplicacion.post('/guardarUsuario', async (solicitud, respuesta) => {
    try {
        const { nombre, rut, correo, telefono, fechaNacimiento, nacionalidad, genero, direccion, contrasena } = solicitud.body;
        // Encriptamos la contraseña recibida desde frontend
        const salt = bcrypt.genSaltSync(10);
        const contrasenaHash = bcrypt.hashSync(contrasena, salt);
        
        // ARREGLADO: Quitamos el JSON.parse(direccion) ya que viene como un objeto directo del frontend
        const nuevoUsuario = new Usuario({ nombre, rut, correo, telefono, fechaNacimiento, nacionalidad, genero, direccion: direccion, contrasena: contrasenaHash });

        await nuevoUsuario.save();
        respuesta.status(200).json({ message: 'Datos Ingresados Correctamente' });
    }
    catch (excepcion) {
        respuesta.status(400).json({ message: excepcion.message || 'No ha sido posible guardar los datos' });
    }
});

// Método GET para leer datos de USUARIOS
aplicacion.get('/obtenerUsuarios', async (request, response) => {
    try {
        // SOLUCIÓN ULTRA SEGURA: Buscamos en la colección usando Mongoose, si viene vacía por temas de nombres,
        // intentamos buscar directamente en la colección nativa por si se creó con Mayúscula o en plural.
        let usuarios = await Usuario.find();
        
        if (!usuarios || usuarios.length === 0) {
            // Intento alternativo nativo por si la colección en Compass se llama 'Usuarios' con mayúscula
            usuarios = await mongoose.connection.db.collection('Usuarios').find({}).toArray();
        }
        if (!usuarios || usuarios.length === 0) {
            // Otro intento por si acaso se llama 'usuarios'
            usuarios = await mongoose.connection.db.collection('usuarios').find({}).toArray();
        }

        response.json(usuarios);
    } catch (excepcion) {
        response.status(500).json({ message: 'No ha sido posible obtener los datos. ', excepcion });
    }
});

// Método GET para leer datos de PAISES
aplicacion.get('/obtenerPaises', async (request, response) => {
    try {
        const paises = await Pais.find();
        response.json(paises);
    } catch (excepcion) {
        response.status(500).json({ message: 'No ha sido posible obtener los datos. ', excepcion });
    }
});

// Método GET para leer datos de COMUNAS
aplicacion.get('/obtenerComunas', async (request, response) => {
    try {
        const comunas = await Comuna.find();
        response.json(comunas);
    } catch (excepcion) {
        response.status(500).json({ message: 'No ha sido posible obtener los datos. ', excepcion });
    }
});

// Método POST para registrar un Vehículo
aplicacion.post('/guardarVehiculo', async (request, response) => {
    try {
        const nuevoVehiculo = new Vehiculo(request.body);
        await nuevoVehiculo.save();
        response.status(201).json({ message: 'Vehículo registrado con éxito.' });
    } catch (excepcion) {
        response.status(400).json({ message: 'Error al registrar vehículo', error: excepcion.message });
    }
});

aplicacion.get('/obtenerVehiculos', async (request, response) => {
    try {
        const vehiculos = await Vehiculo.aggregate([
            {
                $lookup: {
                    from: 'usuarios',         
                    localField: 'usuario',    
                    foreignField: '_id',      
                    as: 'datosUsuario'        
                }
            },
            {
                $unwind: {
                    path: '$datosUsuario',
                    preserveNullAndEmptyArrays: true
                }
            }
        ]);
        response.json(vehiculos);
    } catch (excepcion) {
        response.status(500).json({ message: 'No ha sido posible obtener los datos. ', excepcion });
    }
});

// Si hay un error ERR_CONNECTION_REFUSED, puede ser porque el puerto estaba en uso...
// Usando el terminal de windows, buscamos el ID de la aplicación: netstat -ano | findstr :3000
// Teniendo el ID de la aplicación: taskkill /PID id_app /F