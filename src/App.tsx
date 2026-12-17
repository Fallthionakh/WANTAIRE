import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import { ForgotPassword, Login, Register, ResetPassword } from './pages/Auth'
import Catalog from './pages/Catalog'
import DashboardLayout from './pages/dashboard/DashboardLayout'
import ItemForm from './pages/dashboard/ItemForm'
import Messages from './pages/dashboard/Messages'
import MyItems from './pages/dashboard/MyItems'
import Overview from './pages/dashboard/Overview'
import ProfileEdit from './pages/dashboard/ProfileEdit'
import Stock from './pages/dashboard/Stock'
import Home from './pages/Home'
import ItemDetail from './pages/ItemDetail'
import NotFound from './pages/NotFound'
import PublicProfile from './pages/PublicProfile'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="annonces" element={<Catalog />} />
        <Route path="annonces/:id" element={<ItemDetail />} />
        <Route path="membres/:id" element={<PublicProfile />} />
        <Route path="connexion" element={<Login />} />
        <Route path="inscription" element={<Register />} />
        <Route path="mot-de-passe-oublie" element={<ForgotPassword />} />
        <Route path="reinitialiser" element={<ResetPassword />} />
        <Route path="espace" element={<RequireAuth><DashboardLayout /></RequireAuth>}>
          <Route index element={<Overview />} />
          <Route path="declarer" element={<ItemForm />} />
          <Route path="annonces" element={<MyItems />} />
          <Route path="annonces/:id/modifier" element={<ItemForm />} />
          <Route path="stock" element={<Stock />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:convId" element={<Messages />} />
          <Route path="profil" element={<ProfileEdit />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
