import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '../context/UserContext.jsx'
import TaigaMark from './TaigaMark.jsx'
import './LoginScreen.css'

export default function LoginScreen() {
  const navigate = useNavigate()
  const { users, login } = useUser()
  const [choiceId, setChoiceId] = useState(users[0]?.id ?? '')

  function handleSubmit(e) {
    e.preventDefault()
    if (choiceId) {
      login(choiceId)
      navigate('/issues', { replace: true })
    }
  }

  return (
    <main className="login-screen">
      <section className="login-card">
        <TaigaMark size="md" className="login-taiga-mark" />
        <h1 className="login-brand">AWS Delivery 3 Project</h1>
        <p className="login-tagline">LOVE YOUR PROJECT</p>

        <form className="login-user-form" onSubmit={handleSubmit}>
          <label className="login-field-label" htmlFor="login-user">
            User
          </label>
          <select
            id="login-user"
            className="login-user-select"
            value={choiceId}
            onChange={(e) => setChoiceId(e.target.value)}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} (@{u.username})
              </option>
            ))}
          </select>
          <button type="submit" className="btn-login-primary">
            Sign in
          </button>
        </form>
      </section>
    </main>
  )
}
