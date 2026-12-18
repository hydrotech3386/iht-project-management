/**
 * The motor nameplate schema must ask for power factor. Numbers below are
 * synthetic. This does not call Anthropic and does not use an API key.
 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { readNameplateImages } = require('./index.js');

function stubClient(text) {
  const calls = [];
  return {
    calls,
    beta: {
      messages: {
        async create(body) {
          calls.push(body);
          return { stop_reason: 'end_turn', content: [{ type: 'text', text: text }] };
        }
      }
    }
  };
}

describe('readNameplate power factor', () => {
  it('asks the model for cos φ on a motor plate and keeps it off a pump plate', async () => {
    const motor = stubClient('{"powerFactor":"0.86","notes":""}');
    const result = await readNameplateImages(motor, 'motor', ['synthetic-jpeg']);
    assert.equal(result.powerFactor, '0.86');
    const body = motor.calls[0];
    const schema = body.output_config.format.schema;
    assert.equal(schema.additionalProperties, false);
    assert.ok(schema.required.includes('powerFactor'));
    assert.deepEqual(schema.properties.powerFactor.type, ['string', 'null']);
    assert.match(schema.properties.powerFactor.description, /cos/);
    assert.match(body.system, /[Pp]ower factor \(cos φ\)/);
    assert.match(body.system, /do not guess it from efficiency/i);
    assert.match(body.system, /0\.86 at 400 V 50 Hz/);

    const pump = stubClient('{"pumpBrand":"Acme","notes":""}');
    await readNameplateImages(pump, 'pump', ['synthetic-jpeg']);
    const pumpSchema = pump.calls[0].output_config.format.schema;
    assert.equal(Object.prototype.hasOwnProperty.call(pumpSchema.properties, 'powerFactor'), false);
    assert.equal(pumpSchema.required.includes('powerFactor'), false);
  });
});
