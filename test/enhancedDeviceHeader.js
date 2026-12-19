'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const manifest = require('../widgets/enhanced-device/widget.compose.json');
const composedManifest = require('../app.json');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'widgets', 'enhanced-device', 'public', 'index.html'), 'utf8');
const script = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/)[1];
const headerSetting = manifest.settings.find((setting) => setting.id === 'hideDeviceHeader');
assert.strictEqual(headerSetting.value, false);
assert.deepStrictEqual(composedManifest.widgets['enhanced-device'].settings.find((setting) => setting.id === headerSetting.id), headerSetting);

async function render(overrides)
{
	const elements = {};
	const document = {
		body: { style: {} },
		getElementById(id)
		{
			if (!elements[id])
			{
				elements[id] = { style: {}, innerHTML: '', setAttribute() {}, offsetHeight: 50, offsetTop: 10 };
			}
			return elements[id];
		},
	};
	const capabilities = {
		volume_set: { id: 'volume_set', title: 'Volume', type: 'number', setable: true, value: 0.35, min: 0, max: 1, units: '%' },
		onoff: { id: 'onoff', title: 'Power', type: 'boolean', setable: true, getable: true, value: true },
	};
	const settings = {
		devices: { id: 'tv', name: 'TV', capabilitiesObj: capabilities },
		enableConfiguration: false,
		dense: false,
		fillType: 'system',
		...overrides,
	};
	let height;
	let ready = false;
	let savedCapabilities;
	const Homey = {
		getWidgetInstanceId: () => 'widget',
		getSettings: () => settings,
		setHeight: (value) => { height = value; },
		ready: () => { ready = true; },
		on() {},
		api(method, url, body)
		{
			if (method === 'PUT') savedCapabilities = body.capabilityDisabled;
			if (url.includes('deviceImage=')) return Promise.resolve('icon');
			if (url.includes('deviceId=')) return Promise.resolve(capabilities);
			return Promise.resolve({});
		},
	};
	const context = vm.createContext({ document, Homey, console: { log() {}, error(error) { throw error; } }, setTimeout, clearTimeout });
	vm.runInContext(script, context);
	context.onHomeyReady(Homey);
	await new Promise((resolve) => setImmediate(resolve));
	return { elements, height, ready, context, getSavedCapabilities: () => savedCapabilities };
}

async function main()
{
	const normal = await render({});
	assert.strictEqual(normal.elements.deviceHeader.style.display, 'flex');
	assert.strictEqual(normal.elements.deviceIdentity.style.display, 'flex');
	assert.strictEqual(normal.elements.headerSeperator.style.display, 'flex');
	assert.match(normal.elements.enableEdit.innerHTML, /id="onoff"/);
	assert.doesNotMatch(normal.elements.capabilitiesSection.innerHTML, /id="onoff"/);

	for (const enableConfiguration of [false, true])
	{
		const compact = await render({ hideDeviceHeader: true, enableConfiguration });
		assert.strictEqual(compact.elements.deviceHeader.style.display, enableConfiguration ? 'flex' : 'none');
		assert.strictEqual(compact.elements.deviceIdentity.style.display, 'none');
		assert.strictEqual(compact.elements.enableEdit.style.display, enableConfiguration ? 'flex' : 'none');
		assert.strictEqual(compact.elements.deviceHeader.style.justifyContent, 'flex-end');
		assert.strictEqual(compact.elements.headerSeperator.style.display, 'none');
		assert.match(compact.elements.capabilitiesSection.innerHTML, /id="onoff"/);
		assert.match(compact.elements.capabilitiesSection.innerHTML, /id="volume_set_slide"/);
		assert.match(compact.elements.capabilitiesSection.innerHTML, /id="volume_set">35<\/span><\/b> %/);
		assert.strictEqual(compact.height, 85);
		assert.strictEqual(compact.ready, true);

		if (enableConfiguration)
		{
			compact.elements.editMode.checked = true;
			compact.context.onChangeEditMode();
			await new Promise((resolve) => setImmediate(resolve));
			assert.match(compact.elements.capabilitiesSection.innerHTML, /id="enable_volume_set"/);
			compact.context.document.getElementById('enable_volume_set').checked = false;
			compact.context.onEnableCapability('volume_set');
			compact.elements.editMode.checked = false;
			compact.context.onChangeEditMode();
			await new Promise((resolve) => setImmediate(resolve));
			assert.strictEqual(compact.getSavedCapabilities().volume_set, true);
			assert.doesNotMatch(compact.elements.capabilitiesSection.innerHTML, /id="volume_set_slide"/);
		}
	}

	const dense = await render({ dense: true });
	assert.strictEqual(dense.elements.deviceHeader.style.display, 'flex');
	assert.strictEqual(dense.elements.headerSeperator.style.display, 'none');

	const noDevice = await render({ hideDeviceHeader: true, devices: null });
	assert.strictEqual(noDevice.elements.noDeviceMessage.style.display, 'block');
	assert.strictEqual(noDevice.ready, true);
}

main().catch((error) =>
{
	process.stderr.write(`${error.stack}\n`);
	process.exitCode = 1;
});
