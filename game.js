
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// =====================================
// INITIALIZATION
// =====================================

const container = document.getElementById('game-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 100, 350);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

container.appendChild(renderer.domElement);

// =====================================
// LIGHTING
// =====================================

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(-20, 40, -10);
sunlight.castShadow = true;
scene.add(sunlight);

scene.add(new THREE.HemisphereLight(
    0xffffff,
    0x557744,
    1.5
));

// =====================================
// ENVIRONMENT
// =====================================

// Grass
const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(1000, 1000),
    new THREE.MeshStandardMaterial({ color: 0x41964a })
);

grass.rotation.x = -Math.PI / 2;
grass.position.y = -0.05;
scene.add(grass);

// =====================================
// CURVED TRACK SYSTEM
// =====================================

// Points defining the track's shape.
// The road smoothly curves through these points.
const trackPoints = [
    new THREE.Vector3(0, 0, -20),
    new THREE.Vector3(0, 0, 30),
    new THREE.Vector3(0, 0, 75),
    new THREE.Vector3(18, 0, 115),
    new THREE.Vector3(32, 0, 155),
    new THREE.Vector3(25, 0, 185),
    new THREE.Vector3(0, 0, 210),
    new THREE.Vector3(-25, 0, 240),
    new THREE.Vector3(-30, 0, 275),
    new THREE.Vector3(-12, 0, 305),
    new THREE.Vector3(15, 0, 330),
    new THREE.Vector3(18, 0, 370),
    new THREE.Vector3(0, 0, 410)
];

const trackCurve = new THREE.CatmullRomCurve3(
    trackPoints,
    false,
    'catmullrom',
    0.5
);

const trackLength = trackCurve.getLength();
const trackWidth = 14;

// Road material
const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0x44444a,
    roughness: 0.9,
    side: THREE.DoubleSide
});

// Generate the road surface
function createRoad() {
    const vertices = [];
    const indices = [];

    const segments = 600;
    const halfWidth = trackWidth / 2;

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;

        const point = trackCurve.getPointAt(t);
        const tangent = trackCurve.getTangentAt(t).normalize();

        const side = new THREE.Vector3(
            tangent.z,
            0,
            -tangent.x
        );

        const left = point.clone().addScaledVector(side, -halfWidth);
        const right = point.clone().addScaledVector(side, halfWidth);

        vertices.push(
            left.x, 0.02, left.z,
            right.x, 0.02, right.z
        );

        if (i < segments) {
            const a = i * 2;

            indices.push(
                a, a + 2, a + 1,
                a + 2, a + 3, a + 1
            );
        }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const road = new THREE.Mesh(geometry, roadMaterial);

    road.receiveShadow = true;
    scene.add(road);
}

createRoad();

// Road edges
function createRoadEdges() {
    const leftPoints = [];
    const rightPoints = [];

    const segments = 600;

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;

        const point = trackCurve.getPointAt(t);
        const tangent = trackCurve.getTangentAt(t).normalize();

        const side = new THREE.Vector3(
            tangent.z,
            0,
            -tangent.x
        );

        const left = point.clone().addScaledVector(side, -6.8);
        const right = point.clone().addScaledVector(side, 6.8);

        leftPoints.push(new THREE.Vector3(left.x, 0.08, left.z));
        rightPoints.push(new THREE.Vector3(right.x, 0.08, right.z));
    }

    const edgeMaterial = new THREE.LineBasicMaterial({
        color: 0xffffff
    });

    const leftEdge = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(leftPoints),
        edgeMaterial
    );

    const rightEdge = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(rightPoints),
        edgeMaterial
    );

    scene.add(leftEdge, rightEdge);
}

createRoadEdges();

// Dashed centre line
function createLaneMarkings() {
    const spacing = 15;

    for (let distance = 5; distance < trackLength; distance += spacing) {
        const t = distance / trackLength;

        const point = trackCurve.getPointAt(t);
        const tangent = trackCurve.getTangentAt(t);

        const marking = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, 0.04, 6),
            new THREE.MeshStandardMaterial({
                color: 0xffffff
            })
        );

        marking.position.set(
            point.x,
            0.07,
            point.z
        );

        marking.rotation.y = Math.atan2(
            tangent.x,
            tangent.z
        );

        scene.add(marking);
    }
}

createLaneMarkings();

 // =====================================
 // COUNTRYSIDE ENVIRONMENT
 // =====================================

// Environment materials
const treeGreen = new THREE.MeshStandardMaterial({
    color: 0x176b35,
    flatShading: true
});

const treeLight = new THREE.MeshStandardMaterial({
    color: 0x319447,
    flatShading: true
});

const trunkBrown = new THREE.MeshStandardMaterial({
    color: 0x684326,
    flatShading: true
});

const rockMaterial = new THREE.MeshStandardMaterial({
    color: 0x777c78,
    flatShading: true
});

const hillMaterial = new THREE.MeshStandardMaterial({
    color: 0x367d3e,
    flatShading: true
});

// Create a low-poly pine tree
function createTree(x, z, scale = 1) {
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.25, 1.4, 6),
        trunkBrown
    );

    trunk.position.y = 0.7;
    tree.add(trunk);

    const lowerLeaves = new THREE.Mesh(
        new THREE.ConeGeometry(1.2, 2.2, 7),
        treeGreen
    );

    lowerLeaves.position.y = 2;
    tree.add(lowerLeaves);

    const upperLeaves = new THREE.Mesh(
        new THREE.ConeGeometry(0.85, 1.8, 7),
        treeLight
    );

    upperLeaves.position.y = 3;
    tree.add(upperLeaves);

    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);

    tree.traverse((part) => {
        if (part.isMesh) {
            part.castShadow = true;
        }
    });

    scene.add(tree);
}



// =====================================
// SCENERY PLACEMENT ALONG THE CURVED TRACK
// =====================================

// Get a position beside the track.
// Positive sideOffset = right side.
// Negative sideOffset = left side.
function getTrackSidePosition(distance, sideOffset) {
    const t = distance / trackLength;

    const point = trackCurve.getPointAt(t);
    const tangent = trackCurve.getTangentAt(t).normalize();

    const side = new THREE.Vector3(
        tangent.z,
        0,
        -tangent.x
    );

    return {
        position: point.clone().addScaledVector(side, sideOffset),
        tangent: tangent
    };
}

// =====================================
// TREES CLOSE TO THE ROAD
// =====================================


for (let distance = 8; distance < trackLength - 8; distance += 13) {

    // Left side
    const left = getTrackSidePosition(distance, -25);
    createTree(left.position.x, left.position.z, 1.3);

    // Right side
    const right = getTrackSidePosition(distance + 5, 25);
    createTree(right.position.x, right.position.z, 1.3);

    // Additional smaller trees
    const leftExtra = getTrackSidePosition(distance + 6, -32);
    createTree(leftExtra.position.x, leftExtra.position.z, 0.9);

    const rightExtra = getTrackSidePosition(distance + 10, 32);
    createTree(rightExtra.position.x, rightExtra.position.z, 0.9);
}


// =====================================
// EXTRA TREES FURTHER INTO THE COUNTRYSIDE
// =====================================


for (let i = 0; i < 130; i++) {

    const distance = 8 + Math.random() * (trackLength - 16);

    const side = Math.random() < 0.5 ? -1 : 1;

    const offset = side * (40 + Math.random() * 35);

    const location = getTrackSidePosition(distance, offset);

    createTree(
        location.position.x,
        location.position.z,
        1 + Math.random() * 0.5
    );
}


// =====================================
// ROLLING HILLS IN THE DISTANCE
// =====================================

for (let distance = 15; distance < trackLength - 10; distance += 40) {

    for (const side of [-1, 1]) {

        const offset = side * (55 + Math.random() * 20);

        const location = getTrackSidePosition(distance, offset);

        const hill = new THREE.Mesh(
            new THREE.SphereGeometry(1, 8, 6),
            hillMaterial
        );

        hill.scale.set(
            12 + Math.random() * 10,
            5 + Math.random() * 5,
            18 + Math.random() * 12
        );

        hill.position.set(
            location.position.x,
            -2,
            location.position.z
        );

        hill.rotation.y = Math.atan2(
            location.tangent.x,
            location.tangent.z
        );

        scene.add(hill);
    }
}

// =====================================
// ROADSIDE ROCKS
// =====================================

for (let i = 0; i < 55; i++) {

    const distance = 8 + Math.random() * (trackLength - 16);

    const side = Math.random() < 0.5 ? -1 : 1;

    const offset = side * (9.5 + Math.random() * 4);

    const location = getTrackSidePosition(distance, offset);

    const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(
            0.5 + Math.random() * 0.8,
            0
        ),
        rockMaterial
    );

    rock.position.set(
        location.position.x,
        0.35,
        location.position.z
    );

    rock.rotation.set(
        Math.random(),
        Math.random(),
        Math.random()
    );

    rock.castShadow = true;
    scene.add(rock);
}

// =====================================
// PLAYER CAR
// =====================================

const car = new THREE.Group();
scene.add(car);

// Materials
const bluePaint = new THREE.MeshStandardMaterial({
    color: 0x0878ff,
    metalness: 0.45,
    roughness: 0.3
});

const darkBlue = new THREE.MeshStandardMaterial({
    color: 0x064080,
    metalness: 0.3,
    roughness: 0.35
});

const glass = new THREE.MeshStandardMaterial({
    color: 0x162c42,
    metalness: 0.5,
    roughness: 0.15
});

const black = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.8
});

const silver = new THREE.MeshStandardMaterial({
    color: 0xaaaaaa,
    metalness: 0.8,
    roughness: 0.25
});

const headlights = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.5
});

const taillights = new THREE.MeshStandardMaterial({
    color: 0xff1111,
    emissive: 0xff0000,
    emissiveIntensity: 0.5
});

// Helper function
function addPart(width, height, depth, material, x, y, z) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    car.add(mesh);

    return mesh;
}

// Main body
addPart(1.9, 0.55, 3.5, bluePaint, 0, 0.75, 0);

// Front hood
addPart(1.8, 0.25, 1.1, bluePaint, 0, 1.05, 1.15);

// Rear body
addPart(1.8, 0.3, 0.8, bluePaint, 0, 1.0, -1.3);

// Cabin
addPart(1.45, 0.7, 1.65, darkBlue, 0, 1.35, -0.15);

// Windows
addPart(1.3, 0.48, 0.04, glass, 0, 1.45, 0.69);

// Rear window
addPart(1.3, 0.42, 0.04, glass, 0, 1.43, -0.98);

// Side windows
for (const x of [-0.74, 0.74]) {
    addPart(0.04, 0.43, 1.0, glass, x, 1.42, -0.12);
}

// Front bumper
addPart(1.85, 0.18, 0.18, black, 0, 0.52, 1.78);

// Rear bumper
addPart(1.85, 0.18, 0.18, black, 0, 0.52, -1.78);

// Headlights
for (const x of [-0.65, 0.65]) {
    addPart(0.35, 0.16, 0.08, headlights, x, 0.91, 1.78);
}

// Taillights
for (const x of [-0.65, 0.65]) {
    addPart(0.35, 0.16, 0.08, taillights, x, 0.91, -1.78);
}

// Rear spoiler supports
for (const x of [-0.65, 0.65]) {
    addPart(0.12, 0.35, 0.12, black, x, 1.3, -1.5);
}

// Rear spoiler
addPart(2.0, 0.12, 0.4, black, 0, 1.48, -1.5);

// Wheels
const wheels = [];

for (const x of [-0.98, 0.98]) {
    for (const z of [-1.1, 1.1]) {

        const wheelGroup = new THREE.Group();
        wheelGroup.position.set(x, 0.4, z);
        car.add(wheelGroup);

        const tyre = new THREE.Mesh(
            new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12),
            black
        );

        tyre.rotation.z = Math.PI / 2;
        tyre.castShadow = true;
        wheelGroup.add(tyre);

        const rim = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12),
            silver
        );

        rim.rotation.z = Math.PI / 2;
        wheelGroup.add(rim);

        wheels.push(wheelGroup);
    }
}

// Starting position
const startingPoint = trackCurve.getPointAt(0);

car.position.set(
    startingPoint.x,
    0,
    startingPoint.z
);
// =====================================
// DRIVING SETTINGS
// =====================================

let speed = 0;

// Distance travelled along the track
let trackDistance = 0;

// How far the car is from the centre of the road
let lateralOffset = 0;

const maxSpeed = 45;
const acceleration = 20;
const braking = 35;
const friction = 8;
const steeringSpeed = 9;

const keys = {};

window.addEventListener('keydown', (event) => {
    keys[event.key.toLowerCase()] = true;

    if (event.key.startsWith('Arrow')) {
        event.preventDefault();
    }
});

window.addEventListener('keyup', (event) => {
    keys[event.key.toLowerCase()] = false;
});

// =====================================
// GAME UPDATE
// =====================================

const clock = new THREE.Clock();

function update(dt) {

    // =====================================
    // ACCELERATION AND BRAKING
    // =====================================
    if (keys['w'] || keys['arrowup']) {
        speed += acceleration * dt;
    }
    else if (keys['s'] || keys['arrowdown']) {
        speed -= braking * dt;
    }
    else {
        speed -= friction * dt;
    }

    speed = THREE.MathUtils.clamp(speed, 0, maxSpeed);

    // =====================================
    // STEERING
    // =====================================

    let steering = 0;

    if (keys['a'] || keys['arrowleft']) {
        steering = 1;
    }

    if (keys['d'] || keys['arrowright']) {
        steering = -1;
    }

    // Steering becomes more responsive at higher speeds
    lateralOffset += steering * steeringSpeed * dt *
        (0.3 + speed / maxSpeed);

    // Keep the car within the road boundaries
    lateralOffset = THREE.MathUtils.clamp(
        lateralOffset,
        -5.5,
        5.5
    );

    // =====================================
    // MOVE ALONG THE TRACK
    // =====================================

    trackDistance += speed * dt;

    // Stop at the end of the track for now
    if (trackDistance >= trackLength - 3) {
        trackDistance = trackLength - 3;
        speed = 0;
    }

    const progress = trackDistance / trackLength;

    // Get the road's position and direction
    const trackPosition = trackCurve.getPointAt(progress);

    const trackTangent = trackCurve
        .getTangentAt(progress)
        .normalize();

    // Calculate the sideways direction of the road
    const side = new THREE.Vector3(
        trackTangent.z,
        0,
        -trackTangent.x
    );

    // Place the car on the road
    const carPosition = trackPosition.clone().addScaledVector(
        side,
        lateralOffset
    );

    car.position.set(
        carPosition.x,
        0,
        carPosition.z
    );

    // =====================================
    // CAR ROTATION
    // =====================================

    const roadAngle = Math.atan2(
        trackTangent.x,
        trackTangent.z
    );

    car.rotation.y = THREE.MathUtils.lerp(
        car.rotation.y,
        roadAngle + steering * 0.08,
        Math.min(1, dt * 5)
    );

    // =====================================
    // WHEEL ROTATION
    // =====================================

    for (const wheel of wheels) {
        wheel.rotation.x += speed * dt;
    }

    // =====================================
    // THIRD-PERSON CAMERA
    // =====================================

    const targetCamera = new THREE.Vector3(
        car.position.x - trackTangent.x * 11,
        6,
        car.position.z - trackTangent.z * 11
    );

    camera.position.lerp(
        targetCamera,
        Math.min(1, dt * 4)
    );

    const lookTarget = new THREE.Vector3(
        car.position.x + trackTangent.x * 7,
        1,
        car.position.z + trackTangent.z * 7
    );

    camera.lookAt(lookTarget);

    // =====================================
    // SPEED DISPLAY
    // =====================================

    document.getElementById('speed').textContent =
        `SPEED: ${Math.round(speed * 3.6)} KM/H`;
// =====================================
// UPDATE RACE TIMER
// =====================================

// Start when the car moves from its starting position
    if (
        !raceTimerStarted &&
        car.position.distanceTo(raceStartPosition) > 0.001
    ) {
        raceTimerStarted = true;
        raceStartTime = performance.now();
    }

// Display elapsed time
    if (raceTimerStarted) {

        const elapsedTime = performance.now() - raceStartTime;

        const minutes = Math.floor(elapsedTime / 60000);
        const seconds = Math.floor((elapsedTime % 60000) / 1000);
        const milliseconds = Math.floor(elapsedTime % 1000);

        timerDisplay.textContent =
            `TIME: ${String(minutes).padStart(2, '0')}:` +
            `${String(seconds).padStart(2, '0')}.` +
            `${String(milliseconds).padStart(3, '0')}`;
    }
}
// =====================================
// MENU SYSTEM
// =====================================

let gameStarted = false;

const mainMenu = document.getElementById('main-menu');
const worldMenu = document.getElementById('world-menu');
const hud = document.getElementById('hud');
// =====================================
// RACE TIMER
// =====================================

let raceTimerStarted = false;
let raceStartTime = 0;
let raceStartPosition = new THREE.Vector3();

const timerDisplay = document.createElement('div');

timerDisplay.textContent = 'TIME: 00:00.000';

timerDisplay.style.position = 'fixed';
timerDisplay.style.top = '20px';
timerDisplay.style.right = '20px';
timerDisplay.style.display = 'none';
timerDisplay.style.color = 'white';
timerDisplay.style.fontSize = '24px';
timerDisplay.style.fontWeight = 'bold';
timerDisplay.style.fontFamily = 'Arial, sans-serif';
timerDisplay.style.textShadow = '2px 2px 4px black';
timerDisplay.style.zIndex = '100';

document.body.appendChild(timerDisplay);

// Initial camera position
camera.position.set(0, 6, -31);
camera.lookAt(0, 1, -13);

// PLAY button
document.getElementById('play-button').addEventListener('click', () => {
    mainMenu.classList.add('hidden');
    worldMenu.classList.remove('hidden');
});

// BACK button
document.getElementById('back-button').addEventListener('click', () => {
    worldMenu.classList.add('hidden');
    mainMenu.classList.remove('hidden');
});

// Select Green Countryside
document.getElementById('countryside-button').addEventListener('click', () => {
    worldMenu.classList.add('hidden');
    hud.style.display = 'block';

    raceTimerStarted = false;
    raceStartTime = 0;
    raceStartPosition.copy(car.position);

    timerDisplay.textContent = 'TIME: 00:00.000';
    timerDisplay.style.display = 'block';

    gameStarted = true;
});

// =====================================
// MAIN LOOP
// =====================================

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);

    if (gameStarted) {
        update(dt);
    }

    renderer.render(scene, camera);
}

animate();

// =====================================
// WINDOW RESIZE
// =====================================

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
});
