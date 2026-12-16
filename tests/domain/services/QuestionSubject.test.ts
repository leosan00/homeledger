import { checkSubject } from "../../../src/domain/services/QuestionSubject";

const check = (question: string, subject: string | null) =>
  checkSubject(question, subject, ["Ana"]);

it.each([null, "", "gastos", "Ana"])("finds no subject in %p", (subject) => {
  expect(check("quanto a Ana gastou?", subject)).toBe("none");
});

it("accepts a subject the question names", () => {
  expect(check("quanto em jardinagem?", "Jardinagem")).toBe("named");
});

it("rejects a subject the question never wrote", () => {
  expect(check("quanto em jardinagem?", "mercado")).toBe("invented");
});
