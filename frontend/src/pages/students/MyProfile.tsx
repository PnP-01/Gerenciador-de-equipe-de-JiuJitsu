import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../../api/client";
import type { Student } from "../../api/types";
import { StudentDetails } from "../../components/StudentDetails";

export default function MyProfile() {
  const [student, setStudent] = useState<Student | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Student>("/students/me")
      .then(setStudent)
      .catch((err) => setError(errorText(err)));
  }, []);

  return (
    <section>
      <h1 className="text-2xl font-extrabold tracking-tight">{student?.fullName ?? "Meu perfil"}</h1>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}
      {student && (
        <div className="mt-6 space-y-6">
          <StudentDetails student={student} />
          <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-6 text-sm text-neutral-600">
            Veja sua <Link to="/frequencia" className="font-semibold underline">frequência</Link> e seu{" "}
            <Link to="/graduacoes" className="font-semibold underline">progresso de graduação</Link> e suas{" "}
            <Link to="/financeiro" className="font-semibold underline">mensalidades</Link>. Para corrigir algum dado do cadastro, fale com seu professor.
          </div>
        </div>
      )}
    </section>
  );
}
