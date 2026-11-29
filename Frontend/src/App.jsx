import {BrowserRouter,Routes,Route,Navigate} from 'react-router-dom';
import DemoProvider from './services/DemoProvider';
import {useDemo} from './services/context';
import Login from './components/Login';
import Menu from './components/Menu';
import Catalog from './components/Catalog';
import Transactions from './components/Transactions';
import Inventory from './components/Inventory';
import Dashboard from './components/Dashboard';
import {configs} from './components/catalogConfig';
import './App.css';
function Access({module,write=false,children}){const {can}=useDemo();return can(module,write)?children:<Navigate to="/menu" replace/>;}
export default function App(){return <DemoProvider><BrowserRouter><Routes><Route path="/" element={<Login/>}/><Route element={<Menu/>}><Route path="/menu" element={<Dashboard/>}/>{Object.keys(configs).map(k=><Route key={k} path={`/${k}`} element={<Access module={k}><Catalog key={k} table={k}/></Access>}/>)}{['ventas','pedidos'].map(k=><Route key={k} path={`/${k}`} element={<Access module={k}><Transactions key={k} kind={k}/></Access>}/>)}<Route path="/inventario" element={<Access module="inventario"><Inventory/></Access>}/><Route path="/surtir" element={<Access module="inventario" write><Inventory key="surtir" transferOnly/></Access>}/><Route path="/reportes" element={<Access module="reportes"><Dashboard key="reports" reports/></Access>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter></DemoProvider>;}
