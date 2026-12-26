import assert from "node:assert/strict";

const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const databaseHost = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert.ok(authHost && databaseHost, "Run this test with the Firebase Auth and Database emulators.");

async function anonymousUser() {
  const response = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}

async function databaseRequest(path, token, method = "GET", data) {
  const response = await fetch(`http://${databaseHost}/${path}.json?ns=demo-ymtp-default-rtdb&auth=${token}`, {
    method,
    headers: { "content-type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  return response.status;
}

const first = await anonymousUser();
const second = await anonymousUser();
const record = {
  firstName: "Test",
  lastName: "Applicant",
  email: "test@example.com",
  phone: "555-0100",
  gender: "Female",
  ages: ["16 - 24"],
  maritalStatus: "Single",
  studentCategory: "New Student - ( This is your first time application for the program)",
  country: "Canada",
  province: "Ontario",
  branchName: "Test Branch",
  pastorName: "Test Pastor",
  agreedToTerms: true,
  submittedAt: { ".sv": "timestamp" },
};

const path = `applications/${first.localId}/test`;
assert.equal(await databaseRequest(path, first.idToken, "PUT", record), 200, "Valid application must be accepted");
assert.equal(await databaseRequest(path, first.idToken), 401, "Applicants must not read submissions");
assert.equal(await databaseRequest(path, first.idToken, "PUT", record), 401, "Applicants must not overwrite submissions");
assert.equal(await databaseRequest(path, first.idToken, "DELETE"), 401, "Applicants must not delete submissions");
assert.equal(await databaseRequest(`applications/${first.localId}/other`, second.idToken, "PUT", record), 401, "Another user must not write under this UID");
assert.equal(await databaseRequest(`applications/${first.localId}/extra`, first.idToken, "PUT", { ...record, unexpected: "data" }), 401, "Unknown fields must be rejected");
assert.equal(await databaseRequest(`applications/${first.localId}/invalid`, first.idToken, "PUT", { ...record, agreedToTerms: false }), 401, "Unaccepted terms must be rejected");
assert.equal(await databaseRequest(`applications/${first.localId}/region`, first.idToken, "PUT", { ...record, state: "Texas" }), 401, "Wrong country-specific field must be rejected");
assert.equal(await databaseRequest(`applications/${first.localId}/ages`, first.idToken, "PUT", { ...record, ages: ["16 - 24", "16 - 24", "16 - 24", "16 - 24", "16 - 24", "16 - 24"] }), 401, "Too many age choices must be rejected");
assert.equal(await databaseRequest(`applications/${first.localId}/missing-courses`, first.idToken, "PUT", {
  ...record,
  studentCategory: "Returning Student - (You have taken some of the YMTP classes before)",
}), 401, "Returning students must provide courses");
assert.equal(await databaseRequest(`applications/${first.localId}/returning`, first.idToken, "PUT", {
  ...record,
  studentCategory: "Returning Student - (You have taken some of the YMTP classes before)",
  courses: ["YMTP 100 - Principles of Prevailing Prayer"],
}), 200, "Returning student application must be accepted");

console.log("Firebase database rules tests passed.");
