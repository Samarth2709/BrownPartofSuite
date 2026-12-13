import {defineConfig} from 'vite'

export default defineConfig({
  server:{host:'127.0.0.1',fs:{strict:true,deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/private/**','**/*.MOV','**/H206-references*/**']}},
  build:{
    target:'es2022',chunkSizeWarningLimit:800,
    rolldownOptions:{output:{codeSplitting:{groups:[
      {name:'three',test:/\/node_modules\/three\//,priority:4},
      {name:'surfaces',test:/\/src\/(kit|layout|common\/forms|materials\/[^/]+)\.js$/,priority:3},
      {name:'detail',test:/\/src\/detail\//,priority:2},
      {name:'bedrooms',test:/\/src\/bedrooms\//,priority:2},
      {name:'bathroom',test:/\/src\/bathroom\//},
      {name:'storage',test:/\/src\/storage\//},
      {name:'life',test:/\/src\/life\//}
    ]}}}
  }
})
