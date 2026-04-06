import React from "react";
import { motion } from "framer-motion";
import { ShieldAlert } from "lucide-react";

const LoadingScreen = () => {
  return (
    <div className="loading-screen">
      <div className="loading-logo">
        <div className="loading-ring" />
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1, delay: 0.5 }}
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <ShieldAlert size={80} color="var(--primary)" />
        </motion.div>
      </div>
      <motion.div
        className="loading-text"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 1 }}
      >
        Initializing Nexus Shield
      </motion.div>
    </div>
  );
};

export default LoadingScreen;
