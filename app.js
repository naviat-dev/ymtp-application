"use strict";

const returningChoice = "Returning Student - (You have taken some of the YMTP classes before)";
const newChoice = "New Student - ( This is your first time application for the program)";
const sections = [
  {
    title: "Personal information",
    description: "Please use your official names.",
    fields: [
      { id: "firstName", label: "First Name", type: "text", auto: "given-name" },
      { id: "lastName", label: "Last Name", type: "text", auto: "family-name" },
      { id: "email", label: "Email Address", type: "email", auto: "email", max: 254 },
      { id: "phone", label: "Phone Number", type: "tel", auto: "tel", max: 50 },
      { id: "gender", label: "Gender", type: "select", options: ["Male", "Female"] },
      { id: "age", label: "Age", type: "checkbox", options: ["16 - 24", "25 - 34", "35 - 44", "45 - 54", "55 - Above"] },
      { id: "maritalStatus", label: "Marital Status", type: "select", options: ["Married", "Single"] },
    ],
  },
  {
    title: "Student category",
    description: "Tell us about your YMTP experience.",
    fields: [
      { id: "studentCategory", label: "Are you a new or returning student?", type: "radio", options: [returningChoice, newChoice] },
      {
        id: "courses",
        label: "Which of the following courses have you enrolled in, completed, and passed with a passing grade? (Select all that apply.)",
        description: "This is for those who have enrolled in the YMTP program in previous session(s).",
        type: "checkbox",
        visible: () => values.studentCategory === returningChoice,
        options: [
          "YMTP 100 - Principles of Prevailing Prayer",
          "YMTP 101 - Personal Spiritual Formation",
          "YMTP 102 - Brokenness, Holiness, & Wisdom",
          "YMTP 104 - Principles of Deliverance",
          "YMTP 105 - Revival Without Borders",
        ],
      },
    ],
  },
  {
    title: "Church affiliation & agreement",
    description: "This training program is exclusively for MFM members in the Americas and Caribbean only. This information will be used to verify your membership.",
    fields: [
      { id: "country", label: "Country of Residence", type: "select", options: ["United States", "Canada", "Caribbean /South America"] },
      {
        id: "state",
        label: "Which State Are You From?",
        type: "select",
        visible: () => values.country === "United States",
        options: [
          "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
          "Delaware", "Florida", "Geogia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
          "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan",
          "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada",
          "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina",
          "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island",
          "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont",
          "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming",
        ],
      },
      {
        id: "province",
        label: "Which Province Are You From?",
        type: "select",
        visible: () => values.country === "Canada",
        options: [
          "Alberta", "British Columbia", "Manitoba", "New Brunswick", "Newfoundland and Labrador",
          "Nova Scotia", "Ontario", "Prince Edward Island", "Quebec", "Saskatchewan",
        ],
      },
      { id: "branchName", label: "Branch Church Name / Location", type: "text" },
      { id: "pastorName", label: "Branch Pastor's Names", type: "text" },
      { id: "terms", label: "Terms and Conditions", type: "terms" },
    ],
  },
];

const values = Object.create(null);
const $ = (id) => document.getElementById(id);
const form = $("registration-form");
const fields = $("form-fields");
const message = $("form-message");
const next = $("next-button");
const back = $("back-button");
const clear = $("clear-button");
const stepButtons = [...document.querySelectorAll(".step")];
let current = 0;
let reviewReturn = false;
let finished = false;
let submitting = false;
let firebaseServices;

function create(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function visibleFields(section) {
  return section.fields.filter((field) => !field.visible || field.visible());
}

function answered(field) {
  const value = values[field.id];
  return Array.isArray(value) ? value.length > 0 : typeof value === "boolean" ? value : Boolean(value?.trim());
}

function valid(field) {
  if (!answered(field)) return false;
  if (field.type === "email") {
    const input = document.createElement("input");
    input.type = "email";
    input.value = values[field.id];
    return input.validity.valid;
  }
  return true;
}

function updateProgress() {
  const activeFields = sections.flatMap(visibleFields);
  const count = activeFields.filter(answered).length;
  const percent = Math.round(count / activeFields.length * 100);
  $("progress-percent").textContent = `${percent}%`;
  $("progress-fill").style.width = `${percent}%`;
  $("progress-label").textContent = `${count} of ${activeFields.length} questions answered`;
  $("progress-bar").setAttribute("aria-valuemax", String(activeFields.length));
  $("progress-bar").setAttribute("aria-valuenow", String(count));
  stepButtons.forEach((button, index) => {
    const complete = index < sections.length && visibleFields(sections[index]).every(valid);
    button.classList.toggle("active", index === current && !finished);
    button.classList.toggle("complete", complete || (index === 3 && finished));
    if (index === current && !finished) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
    button.querySelector(".step-num").textContent = complete || (index === 3 && finished) ? "✓" : String(index + 1);
  });
}

function updateValue(field, input) {
  if (field.type === "checkbox") {
    values[field.id] = [...fields.querySelectorAll(`input[name="${field.id}"]:checked`)].map((option) => option.value);
  } else if (field.type === "terms") {
    values.terms = input.checked;
  } else {
    values[field.id] = input.value;
  }
  message.textContent = "";
  if (field.id === "studentCategory" || field.id === "country") {
    render();
    document.getElementById(input.id).focus({ preventScroll: true });
  } else {
    const wrapper = input.closest(".field");
    wrapper.removeAttribute("aria-invalid");
    wrapper.querySelectorAll("[aria-invalid]").forEach((control) => control.removeAttribute("aria-invalid"));
    updateProgress();
  }
}

function fieldElement(field) {
  const isGroup = ["checkbox", "radio", "terms"].includes(field.type);
  const wrapper = create(isGroup ? "fieldset" : "div", `field${isGroup ? " wide choice-field" : ""}`);
  const label = create(isGroup ? "legend" : "label", "", `${field.label} `);
  if (!isGroup) label.htmlFor = field.id;
  const star = create("b", "", "*");
  star.setAttribute("aria-hidden", "true");
  label.append(star);
  wrapper.append(label);
  if (field.description) wrapper.append(create("p", "field-hint", field.description));

  if (isGroup) {
    const options = field.type === "terms" ? ["I agree with the Terms and Conditions: "] : field.options;
    const choices = create("div", "choice-list");
    options.forEach((option, index) => {
      const optionLabel = create("label", "choice");
      const input = create("input");
      input.type = field.type === "radio" ? "radio" : "checkbox";
      input.name = field.id;
      input.id = `${field.id}-${index}`;
      input.value = option;
      input.checked = field.type === "terms" ? Boolean(values.terms) :
        field.type === "radio" ? values[field.id] === option : (values[field.id] || []).includes(option);
      input.addEventListener("change", () => updateValue(field, input));
      const text = create("span", "", option);
      if (field.type === "terms") {
        const link = create("a", "", "https://tinyurl.com/mfmterms");
        link.href = "https://tinyurl.com/mfmterms";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        text.append(link);
      }
      optionLabel.append(input, text);
      choices.append(optionLabel);
    });
    wrapper.append(choices);
    return wrapper;
  }

  let input;
  if (field.type === "select") {
    input = create("select");
    const placeholder = create("option", "", "Choose");
    placeholder.value = "";
    input.append(placeholder);
    field.options.forEach((option) => {
      const element = create("option", "", option);
      element.value = option;
      input.append(element);
    });
  } else {
    input = create("input");
    input.type = field.type;
    input.maxLength = field.max || 200;
    input.placeholder = "Your answer";
    if (field.auto) input.autocomplete = field.auto;
  }
  input.id = field.id;
  input.name = field.id;
  input.required = true;
  input.value = values[field.id] || "";
  input.addEventListener(field.type === "select" ? "change" : "input", () => updateValue(field, input));
  wrapper.append(input);
  return wrapper;
}

function render(focus = false) {
  message.textContent = "";
  fields.replaceChildren();
  const isReview = current === 3;
  $("section-indicator").textContent = `SECTION ${current + 1} OF 4`;
  $("form-title").textContent = isReview ? "Review your registration" : sections[current].title;
  $("form-description").textContent = isReview ? "Confirm that your registration details are correct." : sections[current].description;
  document.querySelector(".required-note").hidden = isReview;
  back.hidden = current === 0;
  next.hidden = false;
  next.textContent = isReview ? "Submit application" : reviewReturn ? "Return to review" : "Continue";
  $("action-note").textContent = isReview ? "Please review your answers before submitting." : "";

  if (isReview) {
    sections.forEach((section, index) => {
      const group = create("section", "review-group");
      const head = create("div", "review-head");
      head.append(create("h3", "", section.title));
      const edit = create("button", "edit-link", "Edit");
      edit.type = "button";
      edit.setAttribute("aria-label", `Edit ${section.title.toLowerCase()}`);
      edit.addEventListener("click", () => { reviewReturn = true; go(index); });
      head.append(edit);
      group.append(head);
      const list = create("dl", "review-grid");
      visibleFields(section).forEach((field) => {
        const row = create("div");
        const value = values[field.id];
        const display = field.type === "terms" ? (value ? "I agree" : "Not answered") :
          Array.isArray(value) ? value.join(", ") : value || "Not answered";
        row.append(create("dt", "", field.label), create("dd", answered(field) ? "" : "empty-answer", display));
        list.append(row);
      });
      group.append(list);
      fields.append(group);
    });
  } else {
    const grid = create("div", "field-grid");
    visibleFields(sections[current]).forEach((field) => grid.append(fieldElement(field)));
    fields.append(grid);
  }
  updateProgress();
  if (focus) {
    $("form-title").focus({ preventScroll: true });
    if (window.innerWidth <= 800) document.querySelector(".form-panel").scrollIntoView({ block: "start", behavior: "smooth" });
  }
}

function go(step) {
  if (submitting) return;
  current = step;
  finished = false;
  render(true);
}

function validateSection(index) {
  const invalid = visibleFields(sections[index]).filter((field) => !valid(field));
  if (!invalid.length) return true;
  message.textContent = "Please check the highlighted fields and complete the required information.";
  invalid.forEach((field) => {
    const input = document.getElementById(field.id) || document.getElementById(`${field.id}-0`);
    input.setAttribute("aria-invalid", "true");
    input.closest(".field").setAttribute("aria-invalid", "true");
  });
  const first = invalid[0];
  (document.getElementById(first.id) || document.getElementById(`${first.id}-0`)).focus();
  return false;
}

function applicationData() {
  const application = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    gender: values.gender,
    ages: values.age,
    maritalStatus: values.maritalStatus,
    studentCategory: values.studentCategory,
    country: values.country,
    branchName: values.branchName.trim(),
    pastorName: values.pastorName.trim(),
    agreedToTerms: values.terms,
  };
  if (application.studentCategory === returningChoice) application.courses = values.courses;
  if (application.country === "United States") application.state = values.state;
  if (application.country === "Canada") application.province = values.province;
  return application;
}

async function submitApplication(application) {
  const config = window.YMTP_FIREBASE_CONFIG;
  if (!config || !["apiKey", "authDomain", "databaseURL", "projectId", "appId"].every((key) => typeof config[key] === "string" && config[key].trim())) {
    throw new Error("Firebase is not configured. Contact the training institute before submitting.");
  }
  if (!navigator.onLine) throw new Error("You appear to be offline. Reconnect and try again.");
  if (!firebaseServices) {
    const [appSdk, authSdk, databaseSdk] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js"),
    ]);
    const app = appSdk.initializeApp(config);
    firebaseServices = { authSdk, databaseSdk, auth: authSdk.getAuth(app), database: databaseSdk.getDatabase(app) };
  }
  const { authSdk, databaseSdk, auth, database } = firebaseServices;
  await auth.authStateReady();
  const user = auth.currentUser || (await authSdk.signInAnonymously(auth)).user;
  if (!user.isAnonymous) throw new Error("An unexpected Firebase account is signed in. Contact the training institute.");
  const applicationRef = databaseSdk.push(databaseSdk.ref(database, `applications/${user.uid}`));
  await databaseSdk.set(applicationRef, { ...application, submittedAt: databaseSdk.serverTimestamp() });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitting || finished) return;
  if (current < 3) {
    if (!validateSection(current)) return;
    if (reviewReturn) { reviewReturn = false; go(3); }
    else go(current + 1);
    return;
  }
  const incomplete = sections.findIndex((section) => visibleFields(section).some((field) => !valid(field)));
  if (incomplete !== -1) { go(incomplete); validateSection(incomplete); return; }
  submitting = true;
  [next, back, clear, ...stepButtons, ...fields.querySelectorAll("button")].forEach((button) => { button.disabled = true; });
  message.textContent = "Sending your application. Please keep this page open until you receive confirmation.";
  try {
    await submitApplication(applicationData());
    finished = true;
    fields.replaceChildren();
    const success = create("div", "finished");
    success.append(create("div", "checkmark", "✓"), create("h3", "", "Application submitted"), create("p", "", "Thank you! Your application has been submitted."));
    fields.append(success);
    $("form-title").textContent = "Thank you";
    $("form-description").textContent = "Your application has been received.";
    message.textContent = "";
    back.hidden = true;
    next.hidden = true;
    $("action-note").textContent = "";
    updateProgress();
  } catch (error) {
    console.error("Application submission failed:", error);
    message.textContent = error.message && (error.message.startsWith("Firebase is not configured") || error.message.startsWith("You appear to be offline") || error.message.startsWith("An unexpected Firebase"))
      ? error.message
      : "Your application could not be submitted. Please check your connection and try again, or contact the training institute.";
  } finally {
    submitting = false;
    [next, back, clear, ...stepButtons, ...fields.querySelectorAll("button")].forEach((button) => { button.disabled = false; });
    if (finished) stepButtons.forEach((button) => { button.disabled = true; });
  }
});

back.addEventListener("click", () => { reviewReturn = false; go(Math.max(0, current - 1)); });
clear.addEventListener("click", () => {
  if (submitting) return;
  Object.keys(values).forEach((key) => delete values[key]);
  reviewReturn = false;
  stepButtons.forEach((button) => { button.disabled = false; });
  go(0);
});
stepButtons.forEach((button) => button.addEventListener("click", () => {
  if (!finished && !submitting) { reviewReturn = false; go(Number(button.dataset.step)); }
}));

render();
