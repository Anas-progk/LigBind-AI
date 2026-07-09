import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Logout from './Logout';

export const Navbar = ({ isLoggedIn, setIsLoggedIn }) => {
    const button = { marginRight: '20px', fontSize: '1.2rem', fontWeight: '700', padding: '0.3rem 1.4rem' };

    // Get current route to conditionally resize navbar
    const location = useLocation();
    
    // Hide entirely on new UI routes to prevent overlap
    if (location.pathname.startsWith('/ui')) {
        return null;
    }

    const isDockingPage = location.pathname === '/ml/docking';

    return (
        <AppBar
            sx={{
                bgcolor: '#333',
                height: isDockingPage ? '40px' : (isLoggedIn ? '60px' : '90px'), // Smaller on docking page
                minHeight: isDockingPage ? '40px' : 'auto', // Ensure min-height doesn't override
                transition: 'height 0.3s ease-in-out',
                display: 'flex',
                justifyContent: 'center'
            }}
        >
            <Toolbar sx={{ minHeight: isDockingPage ? '40px !important' : 'auto' }}>
                <Typography variant={isDockingPage ? "h6" : "h4"} component="div" sx={{ flexGrow: 1, transition: 'all 0.3s' }}>
                    LigBind AI
                </Typography>

                {!isLoggedIn ? (
                    <>
                        <Button variant="contained" style={button} color="error" component={Link} to="/login">
                            Login
                        </Button>

                        <Button variant="contained" style={button} color="success" component={Link} to="/signup">
                            Signup
                        </Button>
                    </>
                ) : (
                    <div style={{ marginTop: isDockingPage ? "0" : "-8px" }}>
                        <Logout setIsLoggedIn={setIsLoggedIn} />
                    </div>

                )}
            </Toolbar>
        </AppBar>
    );
};
