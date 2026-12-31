import test from "node:test";
import assert from "node:assert/strict";
import { whatsappGroupHref } from "../src/features/courses/utils/whatsapp-group.ts";
test("valid invite URLs are normalized, including optional query parameters",()=>{
  const invite="https://chat.whatsapp.com/EXAMPLEInviteToken123";
  assert.equal(whatsappGroupHref(invite),invite);
  assert.equal(whatsappGroupHref(" "+invite+"?mode=ac_t "),invite);
});
test("missing links, legacy phone numbers and unsafe URLs are never linked",()=>{
  for(const value of [null,undefined,"","+919999999999","javascript:alert(1)","https://chat.whatsapp.com.evil.invalid/EXAMPLEInviteToken123","http://chat.whatsapp.com/EXAMPLEInviteToken123","https://chat.whatsapp.com@evil.invalid/EXAMPLEInviteToken123","https://wa.me/919999999999","https://chat.whatsapp.com/EXAMPLEInviteToken123/other"]) {
    assert.equal(whatsappGroupHref(value),null);
  }
});
