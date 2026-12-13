# PesaShield AI
## Multilingual 3D NLP expert system for mobile money fraud detection
Karatina University • COM 316 • Assignment 2 • Group B2

**Group members:** [Insert names and registration numbers]
**Lecturer:** Dr. Thomas K. Njoroge
**Status:** Draft technical report. Complete team information, screenshots, browser test results and final references before submission.

## 1. Problem analysis
Mobile money users can receive deceptive messages using urgency, credential requests, impersonation, fake rewards, reversal requests and unusual USSD instructions. Code switching between Kenyan English, Kiswahili and Sheng complicates conventional keyword matching. PesaShield demonstrates how a local NLP system can extract interpretable evidence and apply expert rules to flag suspicious messages. It does not authenticate sender IDs or guarantee fraud detection.

Objectives: build a custom multilingual lexical pipeline; extract financial entities; identify urgency and coercion; evaluate at least 25 compound rules; explain the decision in a live 3D scene; support synthetic testing without external NLP APIs.

## 2. Architecture
Input console → NLPEngine → structured facts → InferenceEngine + knowledge base → certainty score and rule chain → HTML dashboard and A-Frame components. JSON files are declarative; the browser fetches them from the same local server. The inference engine contains no UI code.

## 3. Lexical and syntactic pipeline
Normalization converts Unicode, case and several contractions and canonicalizes M-Pesa spelling. Regex tokenization preserves URLs, USSD codes, digits and punctuation boundaries. Lexical mappings convert multilingual terms such as chapaa to money. A dictionary of lemmas and conservative suffix stemming reduce variation. POS tags are dictionary-based approximations, not a trained parser. Stop words are removed in an intermediate output; negation and n-grams use the unfiltered canonical sequence so boundaries remain visible. NER uses regex patterns for transaction-code candidates (10 uppercase alphanumeric characters with letters and digits), phone numbers, labelled paybill/till numbers, URLs and USSD strings, amounts and sender ID. The sender is supplied separately.

Negation is a bounded four-token heuristic with punctuation/contrast boundaries. A request and target must occur within four positions in the same clause. N-grams are consecutive bigram/trigram features; their matches augment fuzzy urgency. The current model is a domain-specific n-gram feature scorer, not a production-trained language model. A tiny hand-labelled phrase frequency table supplies add-one smoothed class-conditional probabilities. For each recognized unique n-gram, sum log(P(phrase|risk)/P(phrase|benign)), then apply a sigmoid; equal prior odds yield 0.5 for no recognized phrases. R33 uses scores at least 0.7 with urgency. This demonstrative feature is not calibrated.

## 4. Fuzzy features
Urgency = min(1, (distinct urgency words + 0.5 × distinct intensifiers + 0.5 × matching risk phrases)/3). Coercion = min(1, distinct threat words/2). High membership begins at 0.5. Rules combine semantic and structural features; the numeric values are manually configured and are not calibrated probabilities.

## 5. Knowledge base and inference
The 33 production rules require at least two facts. A rule may forbid facts using its none array. Each rule has a family, signed CF, priority and derived assertions. Forward chaining constructs an agenda and selects highest priority, then most conditions, then alphabetical ID. Fired rules assert facts and cannot fire twice, so termination is guaranteed for the finite rule list. Derived facts permit escalation rules (R29–R30).

To reduce redundant evidence, retain the strongest positive and strongest negative CF within each evidence family. Combine positive support P = 1 − product(1 − positive CF). Combine negative magnitude N = 1 − product(1 − absolute negative CF). Mixed evidence uses (P − N)/(1 − min(P,N)); exact full conflict maps to zero. The displayed risk is the rounded nonnegative CF × 100. Bands: LOW below 35; MEDIUM 35–69; HIGH 70 and above. Negative evidence is not proof of safety.

## 6. 3D interface and XAI
A-Frame provides a local 3D phone, threat gauge and floating multi-page HUD. Custom phone-console, threat-meter and reasoning-hud components listen for controller events and mutate the scene. The HTML panel contains full POS, NER, n-gram and rule details; red evidence tags identify selected suspicious words. The HUD pages through tags, entities, rules and final scores. The phone can cycle synthetic presets.

## 7. Testing and evaluation
Run node tests.mjs or the browser test button. Synthetic examples cover English, Kiswahili, Sheng, negation, transaction receipt, neutral input, USSD and reversal. These are small regression tests, not an estimate of precision, recall or external validity. Record screenshots and result observations from the target computer separately. Verify 3D text, clicking, gauge appearance and console errors in the live browser.

## 8. User manual
Open the extracted project using Live Server. Enter fictional sender and message details, then Analyze SMS. Inspect the risk score, recommendation and evidence. Click the HUD to view additional pages. Clear resets the dashboard. Never enter actual PINs or private messages.

## 9. Limitations and improvements
Rule-based language understanding is limited by vocabulary and spelling variation, simple contextual negation, spoofable sender names, incomplete detection of obfuscation, and hand-set CF values. More diverse annotated examples, formal validation, improved sentence parsing and feature calibration are future work. No authenticity guarantee or operational fraud-blocking capability is claimed.

## 10. Individual viva plan
Member 1: demonstrate tokenization and modify a multilingual mapping.
Member 2: modify a rule CF or conditions and explain the changed result.
Member 3: explain forward chaining, agenda ordering and mixed CF arithmetic.
Member 4: demonstrate custom A-Frame component event handling and HUD.
Each member must personally modify an entry during defense as required by the assignment.

## Source appendices
The complete original HTML, CSS, JavaScript and JSON files are included alongside this report. A combined source appendix is also provided. A-Frame is separately credited as an external rendering dependency.
