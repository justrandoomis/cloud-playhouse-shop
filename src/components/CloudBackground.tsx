import { Cloud } from 'lucide-react';

const CloudBackground = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {/* Sky gradient background */}
      <div className="absolute inset-0 sky-gradient" />
      
      {/* Floating clouds */}
      <div className="absolute top-10 right-10 text-cloud-medium opacity-60 floating-cloud">
        <Cloud size={120} fill="currentColor" strokeWidth={0} />
      </div>
      
      <div className="absolute top-32 left-20 text-cloud-light opacity-50 floating-cloud-slow">
        <Cloud size={80} fill="currentColor" strokeWidth={0} />
      </div>
      
      <div className="absolute top-48 right-1/3 text-cloud-medium opacity-40 floating-cloud-fast">
        <Cloud size={60} fill="currentColor" strokeWidth={0} />
      </div>
      
      <div className="absolute bottom-40 left-10 text-cloud-light opacity-50 floating-cloud">
        <Cloud size={100} fill="currentColor" strokeWidth={0} />
      </div>
      
      <div className="absolute bottom-20 right-20 text-cloud-medium opacity-60 floating-cloud-slow">
        <Cloud size={90} fill="currentColor" strokeWidth={0} />
      </div>
      
      <div className="absolute top-1/2 left-1/4 text-cloud-light opacity-30 floating-cloud-fast">
        <Cloud size={70} fill="currentColor" strokeWidth={0} />
      </div>
      
      <div className="absolute bottom-60 right-1/4 text-cloud-medium opacity-40 floating-cloud">
        <Cloud size={55} fill="currentColor" strokeWidth={0} />
      </div>
    </div>
  );
};

export default CloudBackground;
