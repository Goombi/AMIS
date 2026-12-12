
/************/
/** FIELDS **/
/************/
function disableAllFields() {
	document.querySelectorAll("input, textarea, button").forEach(ele => {ele.setAttribute("disabled", 1)});
	document.querySelectorAll(".help").forEach(ele => {ele.setHTMLUnsafe("")});
}
function modeUpdate(mode) {
	disableAllFields();

	if (mode == "modeAnonVerify") {
		document.querySelectorAll("#publicKey, .partSerial, .partSig, .copyText, .partCopy, .partDel, #partAdd, #verify").forEach(ele => {ele.removeAttribute("disabled")});

		helpSet("base", "Chacun doit dicter les informations à l'extérieur de leurs enveloppes. Cliquez sur Vérifier en bas une fois toute les informations en place.");
		helpSet("privateKey", "---");
		helpSet("publicKey", "Recopiez des enveloppes, elles doivent toutes avoir la même.");
		helpSet("parts", "Entrez uniquement # de série et Signature Anonyme.");
	}
	if (mode == "modeAnonSign") {
		document.querySelectorAll("#privateKey, .partSerial, .partSig, .copyText, .partCopy, .partDel, #partAdd, #sign").forEach(ele => {ele.removeAttribute("disabled")});

		helpSet("base", "Chacun doit dicter les informations sur (pas dans) leurs enveloppes. Cliquez sur Authentifier puis passez au suivant.");
		helpSet("privateKey", "Laisser vide pour en générer une nouvelle.");
		helpSet("publicKey", "Dérivée de la clé privée.");
		helpSet("parts", "Entrez uniquement # de série.");
	}
	if (mode == "modeLock") {
		document.querySelectorAll("#cleartext, #ciphertext, #secretKey, #privateKey, #partAdd, .partSerial, .partDate, .partName, .partShard, .partSig, .partDel, #cipher, .copyText, .partCopy").forEach(ele => {ele.removeAttribute("disabled")});

		helpSet("base", "Remplissez les informations a réutiliser, le reste sera généré, puis cliquez sur Chiffrer.");
		helpSet("cleartext", "Entrez le mot de passe à chiffrer, autrement cette étape sera ignorée.");
		helpSet("ciphertext", "---");
		helpSet("secretKey", "Si aucune clé secrète est entrée, une nouvelle sera générée.");
		helpSet("privateKey", "Si aucune clé privée n'est entrée, une nouvelle sera générée.");
		helpSet("publicKey", "---");
		helpSet("parts", "Ajoutez autant de parts que voulu. Date/Fragment/Signature vides générées.");
	}
	if (mode == "modeUnlock") {
		document.querySelectorAll("#ciphertext, #publicKey, #partAdd, .partSerial, .partDate, .partName, .partShard, .partSig, .partDel, #decipher, .copyText, .partCopy").forEach(ele => {ele.removeAttribute("disabled")});

		helpSet("base", "Entrez les informations des enveloppes réunies, puis cliquez sur Déchiffrer.");
		helpSet("cleartext", "---");
		helpSet("ciphertext", "Recopiez, trouvé dans l'enveloppe correctrice.");
		helpSet("secretKey", "---");
		helpSet("privateKey", "---");
		helpSet("publicKey", "Recopiez, toute les enveloppes doivent avoir la même.");
		helpSet("parts", "Renseignez une part par une ligne. Toute les informations sont attendues.");
	}
	if (mode == "modeUnset") {
		helpSet("base", "Choisissez une action ci-dessus.");
	}
	if (AMIS_STEP == 2) {
		document.getElementById("partCorrectorName").value = "__CORRECTION";
		document.getElementById("partCorrectorName").setAttribute("disabled", 1);
	}
}
function helpSet(elem, text) {
	document.getElementById(elem+"Help").setHTMLUnsafe(text);
}
function partAdd() {
	const table = document.getElementById("parts");
	const row = document.createElement('tr');
	row.className = "part";

	let cell, button;

	cell = document.createElement('td');
	cell.setHTMLUnsafe('<textarea rows=1 cols=10 class="partSerial"></textarea>');
	row.append(cell);

	if (AMIS_STEP == 2) {
		cell = document.createElement('td');
		cell.setHTMLUnsafe('<textarea rows=1 cols=10 class="partDate"></textarea>');
		row.append(cell);

		cell = document.createElement('td');
		cell.setHTMLUnsafe('<textarea rows=1 cols=17 class="partName"></textarea>');
		row.append(cell);

		cell = document.createElement('td');
		cell.setHTMLUnsafe('<textarea rows=2 cols=40 class="partShard"></textarea>');
		row.append(cell);
	}

	cell = document.createElement('td');
	cell.setHTMLUnsafe('<textarea rows=4 cols=40 class="partSig"></textarea>');
	row.append(cell);

	cell = document.createElement('td');
	cell.setHTMLUnsafe('?');
	cell.className = "partValid";
	row.append(cell);

	cell = document.createElement('td');
	button = document.createElement('button');
	button.onclick = partDel;
	button.textContent = "Suppr";
	cell.append(button);
	row.append(cell);

	// cell = document.createElement('td');
	// button = document.createElement('button');
	// button.onclick = partCopy;
	// button.textContent = "Copier";
	// cell.append(button);
	// row.append(cell);

	table.append(row);
}
function partDel() {
	this.parentElement.parentElement.remove();
}
function partError(elem, err) {
	elem.querySelectorAll(".partValid")[0].textContent = err;
	elem.className = "part partError";
	return false;
}
function partSuccess(elem) {
	elem.querySelectorAll(".partValid")[0].textContent = "OK";
	elem.className = "part partSuccess";
}

/************/
/** CRYPTO **/
/************/
function generateRandom() {
	const array = new Uint8Array(32);
	self.crypto.getRandomValues(array);
	return array;
}
async function generateSecretKey() {
	return await window.crypto.subtle.generateKey(
		{name: "AES-GCM", length: 256},
		true, // Extractable
		["encrypt", "decrypt"]
	);
}
async function generatePrivateKey() {
	return await window.crypto.subtle.generateKey(
		{name: "Ed25519"},
		true,
		["sign", "verify"]
	);
}
async function exportKey(key) {
	if (key.type == "private") {
		const exported = await window.crypto.subtle.exportKey("jwk", key);
		const base64 = exported.d.replace(/-/g, "+").replace(/_/g, "/");
		return Uint8Array.from(atob(base64), c => c.charCodeAt(0));
	} else {
		return new Uint8Array((await window.crypto.subtle.exportKey("raw", key)));
	}
}
async function importKey(type, key) {
	if (type == "secret") {
		return await crypto.subtle.importKey(
			"raw",
			key,
			{name: "AES-GCM", length: 256},
			true,
			["encrypt", "decrypt"]
		);
	}
	if (type == "public") {
		return await crypto.subtle.importKey(
			"raw",
			key,
			{name: "Ed25519"},
			true,
			["verify"]
		);
	}
	if (type == "private") {
		const headerPkcs8 = new Uint8Array([0x30,0x2e,0x02,0x01,0x00,0x30,0x05,0x06,0x03,0x2b,0x65,0x70,0x04,0x22,0x04,0x20]);
		const mergedArray = new Uint8Array(headerPkcs8.length + key.length);
		mergedArray.set(headerPkcs8);
		mergedArray.set(key, headerPkcs8.length);
		const privateKey = await crypto.subtle.importKey(
			"pkcs8",
			mergedArray,
			{name: "Ed25519"},
			true, // Extractable
			["sign"]
		);
		const { d, key_ops, ext, ...publicJwk } = await crypto.subtle.exportKey("jwk", privateKey);
		const publicKey = await crypto.subtle.importKey(
			"jwk",
			publicJwk,
			{name: "Ed25519"},
			true,
			["verify"]
		);
		return {privateKey: privateKey, publicKey: publicKey};
	}
}
async function encryptData(bytes, key) {
	// Encrypt
	const iv = window.crypto.getRandomValues(new Uint8Array(12));
	const ciphertext = new Uint8Array(await window.crypto.subtle.encrypt(
		{ name: "AES-GCM", iv: iv },
		key,
		bytes
	));

	// Fuse IV and ciphertext
	const mergedArray = new Uint8Array(iv.length + ciphertext.length);
	mergedArray.set(iv);
	mergedArray.set(ciphertext, iv.length);

	return mergedArray;
}
async function decryptData(bytes, key) {
	// Split IV and ciphertext
	const iv = bytes.subarray(0, 12);
	const ciphertext = bytes.subarray(12);

	// Decrypt
	return await window.crypto.subtle.decrypt(
		{ name: "AES-GCM", iv: iv },
		key,
		ciphertext
	);
}
function xorBytes(a, b) {
	const array = new Uint8Array(32);
	for (let i = 0; i < 32; i++) {
		array[i] = a[i] ^ b[i];
	}
	return array;
}


/*************/
/** HELPERS **/
/*************/
function getDate() {
	return (new Date()).toISOString().split('T')[0];
}
async function setClipboard(text) {
	await navigator.clipboard.write([
		new ClipboardItem({
			["text/plain"]: text,
		})
	]);
}
function bytesToHex(bytes) {
	return (new Uint8Array(bytes)).toHex().toLowerCase();
}
function hexToBytes(hex) {
	return Uint8Array.fromHex(hex.replace(/[^A-Fa-f0-9]/g, ''));
}
function stringToBytes(str) {
	const enc = new TextEncoder();
	return enc.encode(str);
}
function bytesToString(bytes) {
	const dec = new TextDecoder();
	return dec.decode(bytes);
}
function hexFormatLong(hex) {
	return hex.match(/.{4}/gm).join(' ').replace(/(.{39})./g, "$1\n");
}

/***********/
/** TESTS **/
/***********/
async function testsGenerateExportImport() {
	// Generate keys
	let symKey = await generateSecretKey();
	let asymKey = await generatePrivateKey();
	console.log(symKey);
	console.log(asymKey);
	console.log(asymKey.publicKey);
	// Export keys
	let secretKey = await exportKey(symKey);
	console.log(bytesToHex(secretKey));
	let privateKey = await exportKey(asymKey.privateKey);
	console.log(bytesToHex(privateKey));
	let publicKey = await exportKey(asymKey.publicKey);
	console.log(bytesToHex(publicKey));
	// Import keys
	let iSymKey = await importKey("secret", secretKey);
	console.log(iSymKey);
	let iAsymKeyBoth = await importKey("private", privateKey);
	console.log(iAsymKeyBoth);
	let iAsymKeyPub = await importKey("public", publicKey);
	console.log(iAsymKeyPub);
	// Reexport keys
	secretKey = await exportKey(iSymKey);
	console.log(bytesToHex(secretKey));
	privateKey = await exportKey(iAsymKeyBoth.privateKey);
	console.log(bytesToHex(privateKey));
	publicKey = await exportKey(iAsymKeyPub);
	console.log(bytesToHex(publicKey));
}