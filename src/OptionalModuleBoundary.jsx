import React from 'react';
// Optional feature failures must not take down the main game shell.
export default class OptionalModuleBoundary extends React.Component{
 constructor(props){super(props);this.state={failed:false};}
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error){console.error('Optional module failed',error);}
 render(){if(this.state.failed)return <section className="panel" role="alert"><h2>{this.props.name??'Starship Designer'} Unavailable</h2><p>The optional module could not load. Your saved records have not been deleted.</p><button onClick={this.props.onClose}>Return To Battle Lobby</button></section>;return this.props.children;}
}
