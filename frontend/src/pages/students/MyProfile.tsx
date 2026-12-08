import { useEffect, useState } from "react";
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
            Sua frequência, mensalidades e o progresso para a próxima graduação aparecem aqui nas próximas etapas.
            Para corrigir algum dado do cadastro, fale com seu professor.
          </div>
        </div>
      )}
    </section>
  );
}
